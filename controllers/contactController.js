
const db = require('../config/db');
const nodemailer = require('nodemailer');
const emailConfig = require('../config/email');

exports.submitContact = async (req, res) => {
  const { name, email, message } = req.body;
  const sent_at = new Date();
  const user_id = req.session.user ? req.session.user.user_id : null;

  try {
    const query = 'INSERT INTO contacts (user_id, name, email, message, sent_at) VALUES (?, ?, ?, ?, ?)';
    const [results] = await db.execute(query, [user_id, name, email, message, sent_at]);
    console.log('Data inserted successfully:', results);

    const transporter = nodemailer.createTransport({
      host: emailConfig.host,
      port: emailConfig.port,
      secure: emailConfig.secure,
      auth: {
        user: emailConfig.user,
        pass: emailConfig.pass,
      },
      authMethod: 'PLAIN'
    });

    const mailOptions = {
      from: emailConfig.user,
      to: 'contact.bingChilling@gmail.com',
      subject: 'New Contact Form Submission from bingChilling Customer',
      html: `
        <p>A new contact message has been received from a bingChilling customer via the website:</p>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Message:</strong></p>
        <p>${message}</p>
        <p>Sent at: ${sent_at.toLocaleString()}</p>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log('Email sent successfully');
    res.status(200).send('Thank you for your message! We will get back to you soon 💛');

  } catch (error) {
    console.error('Error processing contact submission:', error);
    res.status(500).json({ error: 'An error occurred while submitting your message 😭' });
  }
};
