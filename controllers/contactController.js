// controllers/contactController.js
const db = require('../config/db');

exports.submitContact = async (req, res) => {
  const { name, email, message } = req.body;
  const sent_at = new Date();
  const user_id = req.session.user ? req.session.user.user_id : null;

  try {
    const query = 'INSERT INTO contacts (user_id, name, email, message, sent_at) VALUES (?, ?, ?, ?, ?)';
    const [results] = await db.execute(query, [user_id, name, email, message, sent_at]);

    console.log('Data inserted successfully:', results);
    res.status(200).send('Thank you for your message!');
  } catch (error) {
    console.error('Error inserting contact data:', error);
    res.status(500).send('An error occurred while submitting your message.');
  }
};