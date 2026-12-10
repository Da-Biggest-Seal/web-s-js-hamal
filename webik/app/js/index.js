const express = require('express');
const path = require('path');
const session = require('express-session');
const app = express();

//views
app.set('view engine', 'ejs');  //jazyk
app.set('views', path.join(__dirname, '..', 'views'));

//static files (css, obrazky)
app.use(express.static(path.join(__dirname, '..', '..', 'www')));

//data z formularu
app.use(express.urlencoded({ extended: false }));

//JSON data z AJAX pozadavku (fetch)
app.use(express.json());

//session (prihlaseni uzivatele)
if (!process.env.SESSION_SECRET) {
	throw new Error('Chybí SESSION_SECRET v souboru .env');
}
app.use(session({
	secret: process.env.SESSION_SECRET,
	resave: false,
	saveUninitialized: false,
	cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 24 * 7 }
}));
app.use(require('../controllers/uzivatelController').nactiPrihlaseneho);

app.use(require('../routes/defaultRouter'));

module.exports = app;
