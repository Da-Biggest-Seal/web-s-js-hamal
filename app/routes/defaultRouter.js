// priprava routeru
const router = require('express').Router();
const controller = require('../controllers/defaultController');
const recenzeController = require('../controllers/recenzeController');
const uzivatelController = require('../controllers/uzivatelController');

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

// vsechny ostatni URL jsou chyba
router.use(controller.notFound);

// exportovani routeru pro pouziti v aplikaci
module.exports = router;
