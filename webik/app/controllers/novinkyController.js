// novinky (news kanal) - odber a nove zpravy pres AJAX
const { nacti, uloz } = require('./dataSoubor');
const { muzePsatNovinky } = require('./uzivatelController');

const nactiNovinky = () => nacti('novinky.json', []);
// odbery: [ { email, uzivatelId (null u hosta), datum } ]
const nactiOdbery = () => nacti('odbery.json', []).filter(o => o && typeof o.email === 'string');

const EMAIL = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;

// odber patrici tomuto navstevnikovi: prihlaseny -> podle id uctu, host -> podle e-mailu v session
function najdiOdber(req, odbery = nactiOdbery()) {
	if (req.session.uzivatel) return odbery.find(o => o.uzivatelId === req.session.uzivatel.id) || null;
	if (req.session.odberEmail) return odbery.find(o => o.email === req.session.odberEmail && !o.uzivatelId) || null;
	return null;
}

function stavOdberu(req) {
	const odber = najdiOdber(req);
	return { odber: Boolean(odber), email: odber ? odber.email : null };
}

const posledniId = novinky => novinky.reduce((max, n) => Math.max(max, n.id), 0);

// stranka s novinkami
exports.stranka = (req, res) => {
	res.render('novinky', {
		novinky: nactiNovinky().slice().reverse(),
		...stavOdberu(req),
		muzePsat: muzePsatNovinky(req.session.uzivatel)
	});
};

// GET /api/novinky?po=ID -> stav odberu + novinky novejsi nez ID
exports.api = (req, res) => {
	const novinky = nactiNovinky();
	const po = Number(req.query.po);
	res.json({
		odber: stavOdberu(req).odber,
		posledniId: posledniId(novinky),
		novinky: Number.isFinite(po) ? novinky.filter(n => n.id > po) : []
	});
};

// POST /api/novinky/odber  { email } - prihlaseni k odberu, e-mail je povinny
exports.odber = (req, res) => {
	const email = String(req.body?.email || '').trim().toLowerCase();
	if (!EMAIL.test(email) || email.length > 254) {
		return res.status(400).json({ chyba: 'Zadejte platný e-mail.' });
	}
	const uzivatelId = req.session.uzivatel ? req.session.uzivatel.id : null;
	// odstranit predchozi odber tohoto navstevnika (zmena e-mailu)
	const vsechny = nactiOdbery();
	const muj = najdiOdber(req, vsechny);
	const odbery = vsechny.filter(o => o !== muj);
	if (odbery.some(o => o.email === email)) {
		return res.status(409).json({ chyba: 'Tento e-mail už novinky odebírá.' });
	}
	odbery.push({ email, uzivatelId, datum: new Date().toISOString() });
	uloz('odbery.json', odbery);
	if (!uzivatelId) req.session.odberEmail = email;
	res.json({ odber: true, email });
};

// DELETE /api/novinky/odber - zruseni vlastniho odberu
exports.zrusitOdber = (req, res) => {
	const odbery = nactiOdbery();
	const muj = najdiOdber(req, odbery);
	if (muj) uloz('odbery.json', odbery.filter(o => o !== muj));
	delete req.session.odberEmail;
	res.json({ odber: false, email: null });
};

// POST /api/novinky  { nadpis, text } - jen zamestnanec a majitel (kontroluje router)
exports.pridat = (req, res) => {
	const nadpis = String(req.body?.nadpis || '').trim();
	const text = String(req.body?.text || '').trim();
	if (!nadpis || !text) return res.status(400).json({ chyba: 'Vyplňte nadpis i text.' });
	if (nadpis.length > 100 || text.length > 1000) return res.status(400).json({ chyba: 'Novinka je příliš dlouhá.' });

	const novinky = nactiNovinky();
	const novinka = {
		id: posledniId(novinky) + 1,
		nadpis,
		text,
		autor: req.session.uzivatel.jmeno,
		datum: new Date().toISOString()
	};
	novinky.push(novinka);
	uloz('novinky.json', novinky);
	res.status(201).json(novinka);
};

// pri zruseni uctu smazat i odber
exports.smazOdberUzivatele = id => {
	uloz('odbery.json', nactiOdbery().filter(o => o.uzivatelId !== id));
};
