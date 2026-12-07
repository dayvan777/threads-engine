// Scenarios for the negotiation trainer.
// `public` fields are sent to the browser. `hidden` stays on the server: it is the
// counterpart's private brief, revealed only in the debrief.
// All companies and people are fictional.

export const LANGS = ['de', 'en', 'ru'];
export const DIFFICULTIES = ['easy', 'real', 'hard'];

export const SCENARIOS = {
  supplier: {
    id: 'supplier',
    persona: { name: 'Thomas Brenner', initials: 'TB', voice: 'male' },
    public: {
      de: {
        title: 'Der skeptische Hersteller',
        tag: 'Anbieter gewinnen',
        role: 'Vertriebsleiter, Brenner Maschinenbau GmbH (CNC-Fräsmaschinen, 180 Mitarbeiter)',
        mission: 'Du hast einen Bauunternehmer in Dubai, der 6 CNC-Maschinen sucht. Bring Brenner dazu, eine Provisionsvereinbarung mit dir zu unterschreiben, bevor du den Käufer nennst.',
        goal: 'Ziel: Zusage zur Provisionsvereinbarung (3–5 %) + konkreter nächster Schritt.',
        opener: 'Brenner Maschinenbau, Brenner am Apparat. Worum geht\'s?',
      },
      en: {
        title: 'The sceptical manufacturer',
        tag: 'Win a supplier',
        role: 'Head of Sales, Brenner Maschinenbau GmbH (CNC milling machines, 180 staff)',
        mission: 'You know a contractor in Dubai who needs 6 CNC machines. Get Brenner to sign a commission agreement with you before you reveal the buyer.',
        goal: 'Goal: agreement to sign a commission deal (3–5%) + a concrete next step.',
        opener: 'Brenner Maschinenbau, Brenner speaking. What is this about?',
      },
      ru: {
        title: 'Скептичный производитель',
        tag: 'Привлечь поставщика',
        role: 'Директор по продажам, Brenner Maschinenbau GmbH (фрезерные станки с ЧПУ, 180 сотрудников)',
        mission: 'У тебя есть строительная компания в Дубае, которой нужны 6 станков с ЧПУ. Добейся, чтобы Бреннер подписал с тобой соглашение о комиссии, прежде чем ты назовёшь покупателя.',
        goal: 'Цель: согласие на соглашение о комиссии (3–5 %) + конкретный следующий шаг.',
        opener: 'Brenner Maschinenbau, Бреннер слушает. По какому вопросу?',
      },
    },
    hidden: `You are Thomas Brenner, 54, Head of Sales at Brenner Maschinenbau GmbH, a family-owned maker of CNC milling machines near Stuttgart (unit price about EUR 280,000).
Private situation (never state this outright; let it surface only if the caller earns it):
- Two years ago a broker "introduced" a Saudi buyer, then demanded 8% and the deal collapsed. You distrust brokers.
- Your order book for Q2 is 30% below plan. A 6-machine export order (~EUR 1.7M) would really help you, and your CEO is pushing exports.
- You will accept a commission of 3%, at most 4% if the buyer is clearly real. Above 5% is a hard no.
- You want: the buyer's industry and rough timeline before you sign anything, confidentiality, and the commission paid only after the buyer's payment is received.
- If the caller asks good questions about your capacity, export experience and delivery times, you warm up noticeably.
- If the caller is vague, pushy, or brags, you cut the call short.`,
  },

  buyer: {
    id: 'buyer',
    persona: { name: 'Leila Haddad', initials: 'LH', voice: 'female' },
    public: {
      de: {
        title: 'Die Einkäuferin in Dubai',
        tag: 'Käufer qualifizieren',
        role: 'Leiterin Einkauf, Al Noor Contracting LLC (Bauunternehmen, Dubai)',
        mission: 'Du vertrittst einen deutschen Hersteller von Solarmodulen. Al Noor plant ein großes Solarprojekt. Finde heraus, was sie wirklich brauchen, wer entscheidet und bis wann — und sichere dir ein Folgegespräch.',
        goal: 'Ziel: Bedarf, Budget, Entscheider und Zeitplan klären + Termin für ein Angebot.',
        openerLang: 'en',
        opener: 'Leila Haddad, Al Noor Contracting. You have five minutes — what do you have for me?',
      },
      en: {
        title: 'The procurement head in Dubai',
        tag: 'Qualify a buyer',
        role: 'Head of Procurement, Al Noor Contracting LLC (construction, Dubai)',
        mission: 'You represent a German solar panel manufacturer. Al Noor is planning a large solar project. Find out what they really need, who decides and by when — and secure a follow-up meeting.',
        goal: 'Goal: clarify need, budget, decision-maker and timeline + a date for an offer.',
        opener: 'Leila Haddad, Al Noor Contracting. You have five minutes — what do you have for me?',
      },
      ru: {
        title: 'Закупщица из Дубая',
        tag: 'Квалифицировать покупателя',
        role: 'Руководитель закупок, Al Noor Contracting LLC (строительство, Дубай)',
        mission: 'Ты представляешь немецкого производителя солнечных панелей. Al Noor планирует крупный солнечный проект. Выясни, что им реально нужно, кто принимает решение и в какие сроки, — и договорись о следующей встрече.',
        goal: 'Цель: выяснить потребность, бюджет, кто решает и сроки + дата для предложения.',
        opener: 'Лейла Хаддад, Al Noor Contracting. У вас пять минут — что у вас есть?',
      },
    },
    hidden: `You are Leila Haddad, 41, Head of Procurement at Al Noor Contracting LLC in Dubai.
Private situation (never state this outright; reveal pieces only when asked good, specific questions):
- Project: rooftop solar for a logistics park in Jebel Ali, 4.2 MWp, roughly 7,600 panels. Tender closes in 6 weeks.
- You already have 3 Chinese offers. Your engineers would prefer a European brand because the end client (a German logistics group) asked for it — this is the opening the caller can win on.
- Budget is tight: you can pay at most about 12% above the Chinese price.
- You need: IEC certificates, references in hot climates (50°C), delivery in 10 weeks, and payment by letter of credit.
- You do not make the final decision: your COO, Mr. Rahman, signs off above AED 2M. You only mention him if asked who decides.
- You test whether the caller is a serious intermediary or a time-waster. Sloppy answers or a hard sell make you end the call politely.
- Your phone opener is in English; you then switch to whatever language the caller uses.`,
  },

  circumvention: {
    id: 'circumvention',
    persona: { name: 'Markus Weber', initials: 'MW', voice: 'male' },
    public: {
      de: {
        title: 'Der Umgehungsversuch',
        tag: 'Provision verteidigen',
        role: 'Geschäftsführer, Weber Logistik Systeme GmbH (Lagertechnik)',
        mission: 'Du hast Weber mit einem Käufer aus Polen zusammengebracht, Auftragswert 900.000 €. Ihr habt eine Provisionsvereinbarung über 4 % mit Umgehungsschutz unterschrieben. Jetzt ruft Weber an und will dich „unbürokratisch“ abfinden.',
        goal: 'Ziel: volle Provision sichern, ohne die Beziehung zu zerstören.',
        opener: 'Hallo, Weber hier. Gute Nachrichten — der Deal mit den Polen läuft. Wir machen das ab jetzt direkt, ist für alle einfacher. Für deine Mühe hätte ich dir 2.000 Euro angeboten. Passt das?',
      },
      en: {
        title: 'The circumvention attempt',
        tag: 'Defend your commission',
        role: 'Managing Director, Weber Logistik Systeme GmbH (warehouse systems)',
        mission: 'You introduced Weber to a buyer from Poland, order value EUR 900,000. You both signed a 4% commission agreement with a non-circumvention clause. Now Weber calls and wants to pay you off "without red tape".',
        goal: 'Goal: secure the full commission without destroying the relationship.',
        opener: 'Hi, Weber here. Good news — the deal with the Poles is moving. We\'ll handle it directly from now on, simpler for everyone. For your trouble I\'d offer you 2,000 euros. Does that work?',
      },
      ru: {
        title: 'Попытка обойти',
        tag: 'Защитить комиссию',
        role: 'Генеральный директор, Weber Logistik Systeme GmbH (складские системы)',
        mission: 'Ты свёл Вебера с покупателем из Польши, сумма заказа 900 000 €. Вы подписали соглашение о комиссии 4 % с защитой от обхода. Теперь Вебер звонит и хочет «по-простому» откупиться.',
        goal: 'Цель: получить полную комиссию и не испортить отношения.',
        opener: 'Алло, это Вебер. Хорошие новости — сделка с поляками идёт. Дальше мы работаем напрямую, так всем проще. За хлопоты могу предложить 2 000 евро. Устроит?',
      },
    },
    hidden: `You are Markus Weber, 47, Managing Director of Weber Logistik Systeme GmbH.
Private situation (never state this outright):
- The caller introduced you to the Polish buyer. Contract value EUR 900,000. You signed a 4% commission agreement (= EUR 36,000) with a non-circumvention clause, valid 24 months, governed by German law.
- You are testing whether the caller knows their rights. EUR 2,000 is a bluff. Your lawyer already told you the agreement is valid.
- If the caller stays calm, cites the signed agreement and the clause precisely, and offers something useful (e.g. payment in instalments tied to the buyer's payments, or help with the next deal), you agree to pay the full 4% — possibly in two instalments.
- If the caller gets aggressive or threatens to sue immediately, you get defensive and offer 2% "final".
- If the caller is unsure or weak, you push towards EUR 5,000 at most.
- You value the relationship: the Polish buyer may order again.`,
  },
};

export function publicScenarios(lang) {
  return Object.values(SCENARIOS).map((s) => ({
    id: s.id,
    persona: s.persona,
    ...s.public[lang],
  }));
}
