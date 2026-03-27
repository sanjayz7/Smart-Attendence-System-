const Student = require('../models/Student');
const cacheMiddleware = require('../middleware/cacheMiddleware');

exports.getAllStudents = async (req, res) => {
  try {
    const cacheKey = 'all_students';
    
    return cacheMiddleware.wrap(cacheKey, async () => {
      const students = await Student.find().lean().select('-faceEmbeddings');
      return students;
    }).then(students => {
      res.json(students);
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch students', error: error.message });
  }
};

exports.getStudent = async (req, res) => {
  try {
    const { enrollment } = req.params;
    const cacheKey = `student_${enrollment}`;

    const student = await cacheMiddleware.wrap(cacheKey, async () => {
      return Student.findOne({ enrollment }).lean();
    });

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json(student);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch student', error: error.message });
  }
};

exports.createStudent = async (req, res) => {
  try {
    const { enrollment, name, email, department, semester } = req.body;

    const existing = await Student.findOne({ enrollment });
    if (existing) {
      return res.status(400).json({ message: 'Student already exists' });
    }

    const student = new Student({
      enrollment,
      name,
      email,
      department,
      semester
    });

    await student.save();
    cacheMiddleware.del('all_students');

    res.status(201).json(student);
  } catch (error) {
    res.status(500).json({ message: 'Failed to create student', error: error.message });
  }
};

exports.updateStudent = async (req, res) => {
  try {
    const { enrollment } = req.params;
    const updateData = req.body;

    const student = await Student.findOneAndUpdate(
      { enrollment },
      updateData,
      { new: true, lean: true }
    );

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    cacheMiddleware.del(`student_${enrollment}`);
    cacheMiddleware.del('all_students');

    res.json(student);
  } catch (error) {
    res.status(500).json({ message: 'Failed to update student', error: error.message });
  }
};

exports.getStudentStats = async (req, res) => {
  try {
    const cacheKey = 'student_stats';

    const stats = await cacheMiddleware.wrap(cacheKey, async () => {
      const result = await Student.aggregate([
        {
          $group: {
            _id: null,
            totalStudents: { $sum: 1 },
            trainedStudents: {
              $sum: { $cond: ['$faceTrained', 1, 0] }
            },
            avgLivenessScore: { $avg: '$livenessScore' },
            avgRecognitionScore: { $avg: '$recognitionScore' }
          }
        }
      ]);
      return result[0] || {};
    }, 600);

    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch stats', error: error.message });
  }
};

exports.bulkUpdateTrainingStatus = async (req, res) => {
  try {
    const { updates } = req.body;

    const operations = updates.map(({ enrollment, status, imageCount }) => ({
      updateOne: {
        filter: { enrollment },
        update: {
          $set: {
            faceTrained: status === 'completed',
            trainingImageCount: imageCount,
            updatedAt: new Date()
          }
        }
      }
    }));

    const result = await Student.bulkWrite(operations);

    cacheMiddleware.del('all_students');
    cacheMiddleware.del('student_stats');

    res.json({
      message: 'Bulk update completed',
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to bulk update', error: error.message });
  }
};
