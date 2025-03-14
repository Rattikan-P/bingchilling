const express = require('express');
const app = express();
const path = require('path');

app.set('view engine', 'ejs');
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  const products = [
    // { name: 'CRYBABY Crying For Love Series', price: 1500, image: 'https://link.to/image1.png' },
    // { name: 'Sanrio Characters Blossom And Wagashi', price: 399, image: 'https://link.to/image2.png' },
    // { name: 'Sonny Angel HIPPERS Dreaming Series', price: 399, image: 'https://link.to/image3.png' }
  ];
  res.render('home', { products });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
