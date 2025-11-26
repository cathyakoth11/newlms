const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const Course = require('./models/Course');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static("public"));

app.use(express.urlencoded({ extended: true }));
app.use('/certificates', express.static(path.join(__dirname, 'certificates')));

// ======= MONGODB CONNECTION =======
const MONGODB_URL = process.env.MONGODB_URL || "mongodb+srv://CathyAkoth:hackathon@cluster0.pb5oh.mongodb.net/CodeQueenHackathon?retryWrites=true&w=majority";
mongoose.connect(MONGODB_URL, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log('DB Error:', err));

// ======= Seed a sample course if none exists =======
async function seed() {
  const count = await Course.countDocuments();
  if (count === 0) {
    await Course.create({
      title: "RCCE",
      description: "Demo LMS course stored in MongoDB",
      content: "This is demo training content. Read this and mark complete.",
      completed: false
    });
    console.log('Seeded sample course.');
  }
}
seed().catch(console.error);

// ======= ROUTES =======
app.get('/', async (req, res) => {
  const courses = await Course.find().lean();
  res.render('dashboard', { courses });
});

app.get('/course/:id', async (req, res) => {
  const course = await Course.findById(req.params.id).lean();
  if (!course) return res.status(404).send('Course not found');
  res.render('course', { course });
});

app.post('/complete-course/:id', async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).send('Course not found');

  course.completed = true;
  await course.save();

  // generate certificate
  const safeTitle = course.title.replace(/[^a-z0-9\-_ ]/gi, '').replace(/\s+/g, '_');
  const fileName = `${safeTitle}-certificate.pdf`;
  const filePath = path.join(__dirname, 'certificates', fileName);

  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  doc.pipe(fs.createWriteStream(filePath));
  doc.fontSize(26).text('Certificate of Completion', { align: 'center' });
  doc.moveDown(2);
  doc.fontSize(18).text(`This certifies completion of the course:`, { align: 'center' });
  doc.moveDown();
  doc.fontSize(22).text(course.title, { align: 'center' });
  doc.moveDown(2);
  doc.fontSize(12).text(`Date: ${new Date().toLocaleDateString()}`, { align: 'center' });
  doc.end();

  res.redirect('/certificate/' + course._id);
});

app.get('/certificate/:id', async (req, res) => {
  const course = await Course.findById(req.params.id).lean();
  if (!course) return res.status(404).send('Course not found');
  if (!course.completed) return res.send('Please complete the course first.');

  const safeTitle = course.title.replace(/[^a-z0-9\-_ ]/gi, '').replace(/\s+/g, '_');
  const fileName = `${safeTitle}-certificate.pdf`;
  const fileUrl = '/certificates/' + fileName;

  res.render('certificate', { course, fileUrl });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('LMS running on http://localhost:' + PORT));
