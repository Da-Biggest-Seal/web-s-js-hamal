// uzivatele ulozeni v JSON souboru, hesla jako scrypt hash se solí
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const uzivateleSoubor = path.join(__dirname, '..', 'data', 'uzivatele.json');

function nactiUzivatele() {
	try {
		return JSON.parse(fs.readFileSync(uzivateleSoubor, 'utf8'));
	} catch {
		return [];
	}
}

exports.nactiUzivatele = nactiUzivatele;

function ulozUzivatele(uzivatele) {
	fs.writeFileSync(uzivateleSoubor, JSON.stringify(uzivatele, null, 2));
}

function zahashujHeslo(heslo) {
	const sul = crypto.randomBytes(16).toString('hex');
	const hash = crypto.scryptSync(heslo, sul, 64).toString('hex');
	return `${sul}:${hash}`;
}

function overHeslo(heslo, ulozeno) {
	const [sul, hash] = ulozeno.split(':');
	const zadany = crypto.scryptSync(heslo, sul, 64);
	return crypto.timingSafeEqual(zadany, Buffer.from(hash, 'hex'));
}

function najdiPodleJmena(uzivatele, jmeno) {
	return uzivatele.find(u => u.jmeno.toLowerCase() === jmeno.toLowerCase());
}

// prihlaseni do session (novy session id kvuli session fixation)
function prihlas(req, res, uzivatel) {
	req.session.regenerate(err => {
		if (err) return res.status(500).send('Chyba serveru');
		req.session.uzivatel = { id: uzivatel.id, jmeno: uzivatel.jmeno };
		res.redirect('/ucet');
	});
}

// middleware: prihlaseny uzivatel dostupny ve vsech sablonach
exports.nactiPrihlaseneho = (req, res, next) => {
	res.locals.uzivatel = req.session.uzivatel || null;
	next();
};

// middleware: stranka jen pro prihlasene
exports.jenPrihlaseni = (req, res, next) => {
	if (!req.session.uzivatel) return res.redirect('/prihlaseni');
	next();
};

// registrace
exports.registraceForm = (req, res) => {
	res.render('registrace', { chyba: null, jmeno: '' });
};

exports.registrace = (req, res) => {
	const jmeno = (req.body.jmeno || '').trim();
	const heslo = req.body.heslo || '';
	const heslo2 = req.body.heslo2 || '';
	const uzivatele = nactiUzivatele();

	let chyba = null;
	if (!/^[\p{L}0-9_.-]{3,30}$/u.test(jmeno)) chyba = 'Jméno musí mít 3–30 znaků (písmena, číslice, _ . -).';
	else if (heslo.length < 6) chyba = 'Heslo musí mít alespoň 6 znaků.';
	else if (heslo !== heslo2) chyba = 'Hesla se neshodují.';
	else if (najdiPodleJmena(uzivatele, jmeno)) chyba = 'Uživatel s tímto jménem už existuje.';

	if (chyba) return res.status(400).render('registrace', { chyba, jmeno });

	// nahodne id - nikdy se neopakuje, takze novy uzivatel nezdedi recenze smazaneho uctu
	const id = crypto.randomUUID();
	const novy = { id, jmeno, heslo: zahashujHeslo(heslo), vytvoreno: new Date().toISOString() };
	uzivatele.push(novy);
	ulozUzivatele(uzivatele);
	prihlas(req, res, novy);
};

// prihlaseni
exports.prihlaseniForm = (req, res) => {
	res.render('prihlaseni', { chyba: null, jmeno: '' });
};

exports.prihlaseni = (req, res) => {
	const jmeno = (req.body.jmeno || '').trim();
	const heslo = req.body.heslo || '';
	const uzivatel = najdiPodleJmena(nactiUzivatele(), jmeno);

	if (!uzivatel || !overHeslo(heslo, uzivatel.heslo)) {
		return res.status(401).render('prihlaseni', { chyba: 'Špatné jméno nebo heslo.', jmeno });
	}
	prihlas(req, res, uzivatel);
};

// odhlaseni
exports.odhlaseni = (req, res) => {
	req.session.destroy(() => {
		res.clearCookie('connect.sid');
		res.redirect('/');
	});
};

// stranka uctu
exports.ucet = (req, res) => {
	res.render('ucet', { chyba: null });
};

// zruseni uctu - musi potvrdit heslem
exports.zrusitUcet = (req, res) => {
	const uzivatele = nactiUzivatele();
	const uzivatel = uzivatele.find(u => u.id === req.session.uzivatel.id);

	if (!uzivatel) {
		// ucet uz neexistuje - jen odhlasit
		return exports.odhlaseni(req, res);
	}
	if (!overHeslo(req.body.heslo || '', uzivatel.heslo)) {
		return res.status(401).render('ucet', { chyba: 'Špatné heslo, účet nebyl zrušen.' });
	}

	ulozUzivatele(uzivatele.filter(u => u.id !== uzivatel.id));
	exports.odhlaseni(req, res);
};
