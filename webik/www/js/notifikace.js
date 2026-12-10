// notifikace na obrazovce + kontrola novych novinek (AJAX polling) na vsech strankach
(function () {
	const KLIC = 'novinkyPosledniId';
	const INTERVAL = 10000; // ms

	// zobrazi notifikaci v rohu obrazovky
	window.zobrazNotifikaci = function (nadpis, text, odkaz) {
		const box = document.getElementById('notifikace');
		if (!box) return;
		const el = document.createElement(odkaz ? 'a' : 'div');
		el.className = 'notifikace';
		if (odkaz) el.href = odkaz;
		const h = document.createElement('strong');
		h.textContent = nadpis;
		el.appendChild(h);
		if (text) {
			const p = document.createElement('p');
			p.textContent = text;
			el.appendChild(p);
		}
		box.appendChild(el);
		setTimeout(() => el.classList.add('skryt'), 6000);
		setTimeout(() => el.remove(), 6600);
	};

	function nactiPosledni() {
		try { return Number(localStorage.getItem(KLIC)); } catch { return NaN; }
	}
	function ulozPosledniNovinku(id) {
		try { localStorage.setItem(KLIC, String(id)); } catch { /* bez localStorage */ }
	}
	// pouziva i formular novinek (vlastni novinku neoznamovat)
	window.ulozPosledniNovinku = ulozPosledniNovinku;

	let posledni = nactiPosledni();

	async function zkontroluj() {
		try {
			const dotaz = Number.isFinite(posledni) && posledni > 0 ? '?po=' + posledni : '';
			const res = await fetch('/api/novinky' + dotaz, { headers: { Accept: 'application/json' } });
			if (!res.ok) return;
			const data = await res.json();
			// poprve: jen si zapamatovat stav, at uzivatele nezahltime starymi zpravami
			if (!dotaz) {
				posledni = data.posledniId;
				ulozPosledniNovinku(posledni);
				return;
			}
			if (data.odber) {
				data.novinky.forEach(n => window.zobrazNotifikaci('📰 ' + n.nadpis, n.text, '/novinky'));
				if (data.novinky.length) document.dispatchEvent(new CustomEvent('nove-novinky', { detail: data.novinky }));
			}
			posledni = data.posledniId;
			ulozPosledniNovinku(posledni);
		} catch { /* server nedostupny - zkusime priste */ }
	}

	zkontroluj();
	setInterval(zkontroluj, INTERVAL);
})();
