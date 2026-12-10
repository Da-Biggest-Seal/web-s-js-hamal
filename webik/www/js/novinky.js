// stranka novinek: odber / zruseni odberu a pridani novinky pres AJAX
const odberForm = document.getElementById('odber-form');
const odberAktivni = document.getElementById('odber-aktivni');
const odberEmail = document.getElementById('odber-email');
const odberChyba = document.getElementById('odber-chyba');
const zrusitTlacitko = document.getElementById('odber-zrusit');
const seznam = document.getElementById('novinky-seznam');
const prazdne = document.getElementById('novinky-prazdne');

function vykresliOdber(data) {
	odberAktivni.hidden = !data.odber;
	odberForm.hidden = data.odber;
	odberEmail.textContent = data.email || '';
	odberChyba.hidden = true;
}

// prihlaseni k odberu - e-mail je povinny
odberForm.addEventListener('submit', async e => {
	e.preventDefault();
	odberChyba.hidden = true;
	const tlacitko = odberForm.querySelector('button');
	tlacitko.disabled = true;
	try {
		const res = await fetch('/api/novinky/odber', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email: odberForm.email.value })
		});
		const data = await res.json().catch(() => ({}));
		if (!res.ok) {
			odberChyba.textContent = data.chyba || 'Odběr se nepodařilo zapnout.';
			odberChyba.hidden = false;
			return;
		}
		vykresliOdber(data);
		odberForm.reset();
		zobrazNotifikaci('✅ Odběr zapnut', 'Novinky odebíráte na ' + data.email + '.');
	} catch {
		zobrazNotifikaci('⚠️ Chyba', 'Odběr se nepodařilo zapnout, zkuste to znovu.');
	} finally {
		tlacitko.disabled = false;
	}
});

zrusitTlacitko.addEventListener('click', async () => {
	zrusitTlacitko.disabled = true;
	try {
		const res = await fetch('/api/novinky/odber', { method: 'DELETE' });
		if (!res.ok) throw new Error();
		vykresliOdber(await res.json());
		zobrazNotifikaci('🔕 Odběr zrušen', 'Už vám nebudeme posílat upozornění.');
	} catch {
		zobrazNotifikaci('⚠️ Chyba', 'Odběr se nepodařilo zrušit, zkuste to znovu.');
	} finally {
		zrusitTlacitko.disabled = false;
	}
});

function pridejDoSeznamu(n) {
	const li = document.createElement('li');
	const h = document.createElement('h3');
	h.textContent = n.nadpis;
	const d = document.createElement('p');
	d.className = 'datum';
	d.textContent = n.autor + ' · ' + new Date(n.datum).toLocaleString('cs-CZ');
	const p = document.createElement('p');
	p.className = 'popis';
	p.textContent = n.text;
	li.append(h, d, p);
	seznam.prepend(li);
	prazdne.hidden = true;
}

// nove novinky zachycene pollingem rovnou pridat do seznamu
document.addEventListener('nove-novinky', e => e.detail.forEach(pridejDoSeznamu));

// formular je ve strance jen pro zamestnance a majitele
const form = document.getElementById('novinka-form');
if (form) {
	const chyba = document.getElementById('novinka-chyba');
	form.addEventListener('submit', async e => {
		e.preventDefault();
		chyba.hidden = true;
		const res = await fetch('/api/novinky', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ nadpis: form.nadpis.value, text: form.text.value })
		}).catch(() => null);
		const data = res ? await res.json().catch(() => ({})) : {};
		if (!res || !res.ok) {
			chyba.textContent = data.chyba || 'Novinku se nepodařilo uložit.';
			chyba.hidden = false;
			return;
		}
		pridejDoSeznamu(data);
		ulozPosledniNovinku(data.id); // vlastni novinku neoznamovat
		form.reset();
		zobrazNotifikaci('Novinka zveřejněna', data.nadpis);
	});
}
