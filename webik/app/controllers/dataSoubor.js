// pomocne funkce pro cteni/zapis JSON souboru v app/data
const fs = require('fs');
const path = require('path');

function soubor(nazev) {
	return path.join(__dirname, '..', 'data', nazev);
}

exports.nacti = (nazev, vychozi) => {
	try {
		return JSON.parse(fs.readFileSync(soubor(nazev), 'utf8'));
	} catch {
		return vychozi;
	}
};

exports.uloz = (nazev, data) => {
	fs.writeFileSync(soubor(nazev), JSON.stringify(data, null, 2));
};
