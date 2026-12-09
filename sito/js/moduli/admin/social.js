// KeiPaddock · Social: il piano della settimana di tutti i marchi pubblici, con approvazione della Direzione.
// KeiPaddock è «In arrivo» e non si comunica. Nessuna pubblicazione parte da qui: i canali non sono collegati.
import { h, conferma, esito, stato } from '../../core/ui.js';
import { puoAdmin } from '../../core/permessi.js';
import { SETTIMANA, POST, STATI_POST } from '../../dati/ecosistema-demo.js';
import { ICONE_KP, testa, chip, sola } from './_kp.js';

const st = { stati: {}, marchio: '', esito: '' };
const statoDi = (p) => st.stati[p.id] || p.stato;

export default {
  id: 'social', titolo: 'Social', icona: ICONE_KP.social, gruppo: 'Comunicazione',
  render(c) {
    const s = c.sessione, approva = puoAdmin(s, 'social.approva'), rimanda = puoAdmin(s, 'social.rimanda');
    const marchi = [...new Set(POST.map(p => p.marchio))];
    const post = POST.filter(p => !st.marchio || p.marchio === st.marchio);
    const daApprovare = POST.filter(p => statoDi(p) === 'dec').length;
    const agisci = async (p, nuovo) => {
      const parola = nuovo === 'prog' ? 'Approva' : 'Rimanda';
      const ok = await conferma({ titolo: parola + ' il post?', etichetta: parola, azione: (nuovo === 'prog' ? 'approvare e programmare' : 'rimandare') + ' «' + p.titolo + '»', perimetro: p.marchio + ' · ' + p.canale + ' · ' + SETTIMANA[p.giorno] + ' ' + p.ora,
        conseguenze: nuovo === 'prog' ? ['il post passa a Programmato'] : ['il post torna al Marketing'], responsabilita: nuovo === 'prog' ? 'Direzione' : 'KeiPRO', provvisorio: 'Simulazione: i canali social non sono collegati, nessun post viene pubblicato.' });
      if (!ok) return;
      st.stati[p.id] = nuovo; c.F.registra(s, 'social.' + (nuovo === 'prog' ? 'approvato' : 'rimandato'), p.marchio, p.titolo); st.esito = '«' + p.titolo + '» ' + (nuovo === 'prog' ? 'approvato' : 'rimandato'); c.ridisegna();
    };
    return h('div', { class: 'kp' },
      testa('Social · settimana dal 30 novembre al 6 dicembre · dati dimostrativi', daApprovare ? daApprovare + ' post da approvare' : 'Nessun post da approvare',
        'Il piano di KartLab Pro, KartLab Pro Rental e KeiPRO. KeiPaddock è «In arrivo»: nessun post finché la Direzione non lo apre.'),
      st.esito ? esito(st.esito + ' · registrata nel registro delle azioni') : null,
      approva ? null : sola(rimanda ? 'puoi rimandare un post, l’approvazione è della Direzione.' : 'vedi il piano senza agire.'),
      h('div', { class: 'filtri', role: 'group', 'aria-label': 'Marchio' }, [['', 'Tutti i marchi']].concat(marchi.map(m => [m, m])).map(([v, t]) =>
        h('button', { class: 'filtro', 'aria-pressed': st.marchio === v ? 'true' : 'false', onClick: () => { st.marchio = v; c.ridisegna(); } }, t))),
      h('ol', { class: 'kp-settimana' }, SETTIMANA.map((g, i) => {
        const oggi = post.filter(p => p.giorno === i);
        return h('li', { class: 'kp-giorno', 'data-giorno': String(i) }, h('h3', { class: 'kp-giorno-t' }, g),
          oggi.length ? oggi.map(p => {
            const [parola, cls] = STATI_POST[statoDi(p)];
            return h('article', { class: 'kp-post', 'data-post': p.id },
              h('span', { class: 'piccolo' }, p.ora + ' · ' + p.canale), h('b', null, p.titolo),
              h('span', { class: 'kp-chips' }, chip(p.marchio), stato(cls, parola)),
              statoDi(p) === 'dec' && (approva || rimanda) ? h('span', { class: 'kp-azioni' },
                approva ? h('button', { class: 'btn pieno', onClick: () => agisci(p, 'prog') }, 'Approva') : null,
                rimanda ? h('button', { class: 'btn', onClick: () => agisci(p, 'rim') }, 'Rimanda') : null) : null);
          }) : h('p', { class: 'piccolo kp-vuota' }, 'Niente in programma'));
      })),
      h('p', { class: 'piccolo' }, 'Canali (Instagram, Facebook, TikTok, LinkedIn) non collegati: numeri dei follower e pubblicazione arriveranno con il collegamento, dopo l’ok di Salvo. Il piano vero lo prepara 2 Marketing e Social.'));
  },
};
