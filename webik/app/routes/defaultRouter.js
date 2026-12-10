// priprava routeru
const router = require('express').Router();
const controller = require('../controllers/defaultController');
const recenzeController = require('../controllers/recenzeController');
const uzivatelController = require('../controllers/uzivatelController');
const novinkyController = require('../controllers/novinkyController');
const hodnoceniController = require('../controllers/hodnoceniController');

// custom URL s custom odpovedi
router.get('/hello', controller.hello);

// custom URL s EJS sablonou
router.get(['/','/index'], controller.index);
router.get('/kontakty', controller.kontakty);
router.get('/menu', controller.menu);

// recenze
router.get('/recenze', recenzeController.recenze);
router.post('/recenze', recenzeController.pridatRecenzi);
router.get('/recenze/:id', recenzeController.detailRecenze);
router.post('/recenze/:id/smazat', recenzeController.smazatRecenzi);

// uzivatele
router.get('/registrace', uzivatelController.registraceForm);
router.post('/registrace', uzivatelController.registrace);
router.get('/prihlaseni', uzivatelController.prihlaseniForm);
router.post('/prihlaseni', uzivatelController.prihlaseni);
router.post('/odhlaseni', uzivatelController.odhlaseni);
router.get('/ucet', uzivatelController.jenPrihlaseni, uzivatelController.ucet);
router.post('/ucet/zrusit', uzivatelController.jenPrihlaseni, uzivatelController.zrusitUcet);

// sprava uzivatelu (jen majitel)
router.get('/sprava', uzivatelController.jenRole(uzivatelController.ROLE.MAJITEL), uzivatelController.sprava);
router.post('/sprava/:id/role', uzivatelController.jenRole(uzivatelController.ROLE.MAJITEL), uzivatelController.zmenitRoli);

// novinky (AJAX odber + notifikace)
router.get('/novinky', novinkyController.stranka);
router.get('/api/novinky', novinkyController.api);
router.post('/api/novinky/odber', novinkyController.odber);
router.delete('/api/novinky/odber', novinkyController.zrusitOdber);
const { ROLE } = uzivatelController;
router.post('/api/novinky', uzivatelController.jenRoleApi(ROLE.ZAMESTNANEC, ROLE.MAJITEL), novinkyController.pridat);

// moje hodnoceni jidel (jen prihlaseni, AJAX)
router.get('/hodnoceni', uzivatelController.jenPrihlaseni, hodnoceniController.stranka);
router.get('/api/hodnoceni', hodnoceniController.jenPrihlaseniApi, hodnoceniController.seznam);
router.post('/api/hodnoceni', hodnoceniController.jenPrihlaseniApi, hodnoceniController.pridat);
router.patch('/api/hodnoceni/:id', hodnoceniController.jenPrihlaseniApi, hodnoceniController.upravit);
router.delete('/api/hodnoceni/:id', hodnoceniController.jenPrihlaseniApi, hodnoceniController.smazat);

// neznama API adresa -> JSON chyba
router.use('/api', (req, res) => res.status(404).json({ chyba: 'Nenalezeno' }));

// vsechny ostatni URL jsou chyba
router.use(controller.notFound);

// exportovani routeru pro pouziti v aplikaci
module.exports = router;
