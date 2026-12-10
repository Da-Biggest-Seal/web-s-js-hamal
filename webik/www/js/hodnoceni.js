// moje hodnoceni jidel - seznam (todo list) ovladany pres AJAX
const seznam = document.getElementById('hodnoceni-seznam');
const prazdne = document.getElementById('hodnoceni-prazdne');
const form = document.getElementById('hodnoceni-form');
const chyba = document.getElementById('hodnoceni-chyba');

async function api(metoda, url, telo) {
	const res = await fetch(url, {
		method: metoda,
		headers: telo ? { 'Content-Type': 'application/json' } : {},
		body: telo ? JSON.stringify(telo) : undefined
	});
	if (res.status === 401) { location.href = '/prihlaseni'; throw new Error('neprihlasen'); }
	const data = res.status === 204 ? null : await res.json().catch(() => ({}));
	if (!res.ok) throw new Error((data && data.chyba) || 'Chyba serveru');
	return data;
}

function aktualizujPrazdne() {
	prazdne.textContent = 'Zatím jste nic nepřidali.';
	prazdne.hidden = seznam.children.length > 0;
}

function el(tag, trida, text) {
	const e = document.createElement(tag);
	if (trida) e.className = trida;
	if (text != null) e.textContent = text;
	return e;
}

// jedna polozka seznamu: zobrazeni + uprava na miste
function vykresli(p) {
	const li = el('li');
	li.classList.toggle('ochutnano', p.ochutnano);

	const hlava = el('div', 'hlava');
	const zaskrt = el('input');
	zaskrt.type = 'checkbox';
	zaskrt.checked = p.ochutnano;
	zaskrt.title = 'Ochutnáno';
	const nazev = el('strong', 'jidlo', p.jidlo);
	const upravit = el('button', 'smazat', 'Upravit');
	const smazat = el('button', 'smazat', 'Smazat');
	upravit.type = smazat.type = 'button';
	hlava.append(zaskrt, nazev, upravit, smazat);

	const libi = el('p', 'libi', p.libi || '—');
	const nelibi = el('p', 'nelibi', p.nelibi || '—');
	li.append(hlava, libi, nelibi);

	zaskrt.addEventListener('change', async () => {
		try {
			const nova = await api('PATCH', '/api/hodnoceni/' + p.id, { ochutnano: zaskrt.checked });
			li.replaceWith(vykresli(nova));
		} catch (e) {
			zaskrt.checked = !zaskrt.checked;
			zobrazNotifikaci('⚠️ Chyba', e.message);
		}
	});

	smazat.addEventListener('click', async () => {
		if (!confirm('Smazat hodnocení „' + p.jidlo + '“?')) return;
		try {
			await api('DELETE', '/api/hodnoceni/' + p.id);
			li.remove();
			aktualizujPrazdne();
			zobrazNotifikaci('🗑️ Smazáno', p.jidlo);
		} catch (e) {
			zobrazNotifikaci('⚠️ Chyba', e.message);
		}
	});

	upravit.addEventListener('click', () => li.replaceWith(formularUpravy(p)));
	return li;
}

function formularUpravy(p) {
	const li = el('li');
	const f = el('form', 'uprava');
	const jidlo = el('input');
	jidlo.value = p.jidlo;
	jidlo.required = true;
	jidlo.maxLength = 500;
	jidlo.setAttribute('list', 'jidla');
	const libi = el('textarea');
	libi.value = p.libi;
	libi.placeholder = '👍 Co mi chutná';
	const nelibi = el('textarea');
	nelibi.value = p.nelibi;
	nelibi.placeholder = '👎 Co mi nechutná';
	libi.rows = nelibi.rows = 2;
	libi.maxLength = nelibi.maxLength = 500;
	const tlacitka = el('div', 'tlacitka');
	const ulozit = el('button', null, 'Uložit');
	const zrusit = el('button', 'smazat', 'Zrušit');
	zrusit.type = 'button';
	tlacitka.append(ulozit, zrusit);
	f.append(jidlo, libi, nelibi, tlacitka);
	li.append(f);

	zrusit.addEventListener('click', () => li.replaceWith(vykresli(p)));
	f.addEventListener('submit', async e => {
		e.preventDefault();
		try {
			const nova = await api('PATCH', '/api/hodnoceni/' + p.id, {
				jidlo: jidlo.value, libi: libi.value, nelibi: nelibi.value
			});
			li.replaceWith(vykresli(nova));
			zobrazNotifikaci('💾 Uloženo', nova.jidlo);
		} catch (e) {
			zobrazNotifikaci('⚠️ Chyba', e.message);
		}
	});
	setTimeout(() => jidlo.focus());
	return li;
}

form.addEventListener('submit', async e => {
	e.preventDefault();
	chyba.hidden = true;
	try {
		const p = await api('POST', '/api/hodnoceni', {
			jidlo: form.jidlo.value, libi: form.libi.value, nelibi: form.nelibi.value
		});
		seznam.prepend(vykresli(p));
		aktualizujPrazdne();
		form.reset();
		zobrazNotifikaci('➕ Přidáno', p.jidlo);
	} catch (err) {
		chyba.textContent = err.message;
		chyba.hidden = false;
	}
});

// nacteni seznamu po otevreni stranky
api('GET', '/api/hodnoceni')
	.then(polozky => {
		polozky.slice().reverse().forEach(p => seznam.append(vykresli(p)));
		aktualizujPrazdne();
	})
	.catch(e => { prazdne.textContent = 'Seznam se nepodařilo načíst: ' + e.message; });
