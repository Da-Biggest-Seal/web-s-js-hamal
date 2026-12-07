// recenze ulozene v JSON souboru
const fs = require('fs');
const path = require('path');
const { nactiUzivatele } = require('./uzivatelController');
const recenzeSoubor = path.join(__dirname, '..', 'data', 'recenze.json');

function nactiRecenze() {
	try {
		return JSON.parse(fs.readFileSync(recenzeSoubor, 'utf8'));
	} catch {
		return [];
	}
}

function ulozRecenze(recenze) {
	fs.writeFileSync(recenzeSoubor, JSON.stringify(recenze, null, 2));
}

// k recenzim doplni jmeno autora z uzivatele.json (recenze uklada jen autorId)
function pridejJmenaAutoru(recenze) {
	const jmena = new Map(nactiUzivatele().map(u => [u.id, u.jmeno]));
	return recenze.map(r => ({
		...r,
		autorJmeno: r.autorId == null ? 'Anonym' : (jmena.get(r.autorId) || 'Smazaný uživatel')
	}));
}

// seznam recenzi (jen nadpisy) + formular
exports.recenze = (req, res) => {
	res.render('recenze', { recenze: pridejJmenaAutoru(nactiRecenze()), chyba: null, jeAutor });
};

// ulozeni nove recenze z formulare (jen prihlaseny uzivatel)
exports.pridatRecenzi = (req, res) => {
	if (!req.session.uzivatel) return res.redirect("/prihlaseni");

	const nadpis = (req.body.nadpis || '').trim();
	const popis = (req.body.popis || '').trim();
	const recenze = nactiRecenze();

	if (!nadpis || !popis) {
		return res.status(400).render('recenze', { recenze: pridejJmenaAutoru(recenze), chyba: 'Vyplňte nadpis i popis.', jeAutor });
	}

	const id = recenze.reduce((max, r) => Math.max(max, r.id), 0) + 1;
	const autorId = req.session.uzivatel.id;
	recenze.push({ id, autorId, nadpis, popis, datum: new Date().toISOString() });
	ulozRecenze(recenze);
	res.redirect('/recenze');
};

// detail jedne recenze
exports.detailRecenze = (req, res, next) => {
	const nalezena = nactiRecenze().find(r => r.id === Number(req.params.id));
	if (!nalezena) return next();
	const [recenze] = pridejJmenaAutoru([nalezena]);
	res.render('recenze-detail', { recenze, jeAutor });
};

// muze uzivatel smazat recenzi? (jen jeji autor)
function jeAutor(uzivatel, recenze) {
	return Boolean(uzivatel && recenze.autorId != null && recenze.autorId === uzivatel.id);
}
exports.jeAutor = jeAutor;

// smazani recenze - jen autor
exports.smazatRecenzi = (req, res, next) => {
	const recenze = nactiRecenze();
	const mazana = recenze.find(r => r.id === Number(req.params.id));
	if (!mazana) return next();
	if (!req.session.uzivatel) return res.redirect("/prihlaseni");
	if (!jeAutor(req.session.uzivatel, mazana)) {
		return res.status(403).send("Smazat recenzi může jen její autor.");
	}
	ulozRecenze(recenze.filter(r => r.id !== mazana.id));
	res.redirect('/recenze');
};
