// osobni hodnoceni jidel (co mi chutna / nechutna) - jen pro prihlasene, CRUD pres AJAX
const crypto = require('crypto');
const { nacti, uloz } = require('./dataSoubor');

// jidla z nasi nabidky (napoveda ve formulari, lze napsat i jine)
const JIDLA = [
	'Svíčková na smetaně', 'Vepřový řízek', 'Guláš', 'Smažený sýr', 'Caesar salát', 'Hovězí burger',
	'Espresso', 'Cappuccino', 'Čaj', 'Domácí limonáda', 'Točená Kofola', 'Pivo světlý ležák'
];

// { [uzivatelId]: [ { id, jidlo, libi, nelibi, ochutnano, datum } ] }
const nactiVse = () => nacti('hodnoceni.json', {});

function mojeHodnoceni(req) {
	return nactiVse()[req.session.uzivatel.id] || [];
}

function ulozMoje(req, seznam) {
	const vse = nactiVse();
	vse[req.session.uzivatel.id] = seznam;
	uloz('hodnoceni.json', vse);
}

// kontrola vstupu, vraci { data } nebo { chyba }; castecne = jen poslane polozky (pro uprava)
function zkontroluj(body, castecne) {
	const data = {};
	for (const pole of ['jidlo', 'libi', 'nelibi']) {
		if (body?.[pole] === undefined) {
			if (!castecne && pole === 'jidlo') return { chyba: 'Vyberte jídlo.' };
			if (!castecne) data[pole] = '';
			continue;
		}
		const hodnota = String(body[pole]).trim();
		if (hodnota.length > 500) return { chyba: 'Text je příliš dlouhý.' };
		data[pole] = hodnota;
	}
	if (data.jidlo !== undefined && !data.jidlo) return { chyba: 'Vyberte jídlo.' };
	if (body?.ochutnano !== undefined) data.ochutnano = Boolean(body.ochutnano);
	else if (!castecne) data.ochutnano = false;
	return { data };
}

// middleware pro API: neprihlaseny dostane 401 JSON misto presmerovani
exports.jenPrihlaseniApi = (req, res, next) => {
	if (!req.session.uzivatel) return res.status(401).json({ chyba: 'Musíte se přihlásit.' });
	next();
};

exports.stranka = (req, res) => {
	res.render('hodnoceni', { jidla: JIDLA });
};

// GET /api/hodnoceni
exports.seznam = (req, res) => {
	res.json(mojeHodnoceni(req));
};

// POST /api/hodnoceni
exports.pridat = (req, res) => {
	const { data, chyba } = zkontroluj(req.body, false);
	if (chyba) return res.status(400).json({ chyba });
	const seznam = mojeHodnoceni(req);
	const polozka = { id: crypto.randomUUID(), ...data, datum: new Date().toISOString() };
	seznam.push(polozka);
	ulozMoje(req, seznam);
	res.status(201).json(polozka);
};

// PATCH /api/hodnoceni/:id
exports.upravit = (req, res) => {
	const { data, chyba } = zkontroluj(req.body, true);
	if (chyba) return res.status(400).json({ chyba });
	const seznam = mojeHodnoceni(req);
	const polozka = seznam.find(p => p.id === req.params.id);
	if (!polozka) return res.status(404).json({ chyba: 'Hodnocení nenalezeno.' });
	Object.assign(polozka, data);
	ulozMoje(req, seznam);
	res.json(polozka);
};

// DELETE /api/hodnoceni/:id
exports.smazat = (req, res) => {
	const seznam = mojeHodnoceni(req);
	if (!seznam.some(p => p.id === req.params.id)) return res.status(404).json({ chyba: 'Hodnocení nenalezeno.' });
	ulozMoje(req, seznam.filter(p => p.id !== req.params.id));
	res.status(204).end();
};

// pri zruseni uctu smazat i hodnoceni
exports.smazHodnoceniUzivatele = id => {
	const vse = nactiVse();
	delete vse[id];
	uloz('hodnoceni.json', vse);
};
