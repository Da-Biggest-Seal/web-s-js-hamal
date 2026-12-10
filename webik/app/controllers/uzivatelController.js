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

// role uzivatelu
const ROLE = { MAJITEL: 'majitel', ZAMESTNANEC: 'zamestnanec', UZIVATEL: 'uzivatel' };
const NAZVY_ROLI = { majitel: 'Majitel', zamestnanec: 'Zaměstnanec', uzivatel: 'Uživatel' };
exports.ROLE = ROLE;
exports.NAZVY_ROLI = NAZVY_ROLI;

const roleUzivatele = u => u.role || ROLE.UZIVATEL; // stare ucty nemaji roli -> bezny uzivatel

// muze psat novinky? (zamestnanec a majitel)
exports.muzePsatNovinky = uzivatel => Boolean(uzivatel && [ROLE.ZAMESTNANEC, ROLE.MAJITEL].includes(uzivatel.role));

function najdiPodleJmena(uzivatele, jmeno) {
	return uzivatele.find(u => u.jmeno.toLowerCase() === jmeno.toLowerCase());
}

// ucet majitele "Owner" (heslo "Heslo") musi vzdy existovat - vytvori se pri startu serveru
const MAJITEL_JMENO = 'Owner';
const MAJITEL_HESLO = 'Heslo';
function zajistiMajitele() {
	const uzivatele = nactiUzivatele();
	let majitel = uzivatele.find(u => u.role === ROLE.MAJITEL);
	if (majitel) return;
	majitel = najdiPodleJmena(uzivatele, MAJITEL_JMENO);
	if (majitel) {
		// ucet se jmenem Owner uz existuje -> udelat z nej majitele
		majitel.role = ROLE.MAJITEL;
		majitel.heslo = zahashujHeslo(MAJITEL_HESLO);
	} else {
		uzivatele.push({
			id: crypto.randomUUID(),
			jmeno: MAJITEL_JMENO,
			heslo: zahashujHeslo(MAJITEL_HESLO),
			role: ROLE.MAJITEL,
			vytvoreno: new Date().toISOString()
		});
	}
	ulozUzivatele(uzivatele);
	console.log(`Vytvořen účet majitele: ${MAJITEL_JMENO} / ${MAJITEL_HESLO}`);
}
zajistiMajitele();

// prihlaseni do session (novy session id kvuli session fixation)
function prihlas(req, res, uzivatel) {
	req.session.regenerate(err => {
		if (err) return res.status(500).send('Chyba serveru');
		req.session.uzivatel = { id: uzivatel.id, jmeno: uzivatel.jmeno, role: roleUzivatele(uzivatel) };
		res.redirect('/ucet');
	});
}

// middleware: prihlaseny uzivatel dostupny ve vsech sablonach
// roli cte pokazde ze souboru, aby se zmena role (nebo smazani uctu) projevila hned
exports.nactiPrihlaseneho = (req, res, next) => {
	if (req.session.uzivatel) {
		const ulozeny = nactiUzivatele().find(u => u.id === req.session.uzivatel.id);
		if (ulozeny) {
			req.session.uzivatel = { id: ulozeny.id, jmeno: ulozeny.jmeno, role: roleUzivatele(ulozeny) };
		} else {
			delete req.session.uzivatel; // ucet uz neexistuje
		}
	}
	res.locals.uzivatel = req.session.uzivatel || null;
	res.locals.NAZVY_ROLI = NAZVY_ROLI;
	next();
};

// middleware: stranka / API jen pro urcite role
exports.jenRole = (...role) => (req, res, next) => {
	if (!req.session.uzivatel) return res.redirect('/prihlaseni');
	if (!role.includes(req.session.uzivatel.role)) return res.status(403).send('Na tuto stránku nemáte oprávnění.');
	next();
};

exports.jenRoleApi = (...role) => (req, res, next) => {
	if (!req.session.uzivatel) return res.status(401).json({ chyba: 'Musíte se přihlásit.' });
	if (!role.includes(req.session.uzivatel.role)) return res.status(403).json({ chyba: 'Nemáte oprávnění.' });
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
	const novy = { id, jmeno, heslo: zahashujHeslo(heslo), role: ROLE.UZIVATEL, vytvoreno: new Date().toISOString() };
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
	if (uzivatel.role === ROLE.MAJITEL) {
		return res.status(403).render('ucet', { chyba: 'Účet majitele nelze zrušit.' });
	}
	if (!overHeslo(req.body.heslo || '', uzivatel.heslo)) {
		return res.status(401).render('ucet', { chyba: 'Špatné heslo, účet nebyl zrušen.' });
	}

	ulozUzivatele(uzivatele.filter(u => u.id !== uzivatel.id));
	// smazat i osobni data (require az tady kvuli kruhovym zavislostem)
	require('./hodnoceniController').smazHodnoceniUzivatele(uzivatel.id);
	require('./novinkyController').smazOdberUzivatele(uzivatel.id);
	exports.odhlaseni(req, res);
};

// sprava uzivatelu - jen majitel: prirazovani role zamestnanec
exports.sprava = (req, res) => {
	const uzivatele = nactiUzivatele()
		.map(u => ({ id: u.id, jmeno: u.jmeno, role: roleUzivatele(u) }))
		.sort((a, b) => a.jmeno.localeCompare(b.jmeno, 'cs'));
	res.render('sprava', { uzivatele });
};

exports.zmenitRoli = (req, res) => {
	const nova = req.body.role;
	if (![ROLE.ZAMESTNANEC, ROLE.UZIVATEL].includes(nova)) return res.status(400).send('Neplatná role.');
	const uzivatele = nactiUzivatele();
	const cil = uzivatele.find(u => u.id === req.params.id);
	if (!cil) return res.status(404).send('Uživatel nenalezen.');
	if (cil.role === ROLE.MAJITEL) return res.status(403).send('Roli majitele nelze změnit.');
	cil.role = nova;
	ulozUzivatele(uzivatele);
	res.redirect('/sprava');
};
