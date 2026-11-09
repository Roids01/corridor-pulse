/* Civic glossary: plain-language meanings for the words city government uses, in English and Spanish.
   On any page that loads this file, the first time a term appears it gets a dotted underline; tap or focus it to
   read what it means. /glossary.html lists them all. Turn off with localStorage cp-gloss = "off". */
(() => {
  "use strict";
  const ES = (document.documentElement.dataset.lang || window.cpLang) === "es", L = (en, es) => (ES ? es : en);
  // [key, group, English name, Spanish name, English pattern, Spanish pattern, English meaning, Spanish meaning]
  const G = [
    ["city-manager", "how", "City Manager", "Administrador de la ciudad", "city manager", "administrador(?:a)? (?:de la ciudad|municipal)",
      "Chelsea's charter puts day-to-day government in the hands of an appointed City Manager, who hires department heads and proposes the budget. The City Council is the law-making body: it passes ordinances, approves the budget and borrowing, and confirms some appointments.",
      "La carta de Chelsea deja la gestión diaria en manos de un Administrador de la ciudad nombrado, que contrata a los jefes de departamento y propone el presupuesto. El Concejo Municipal hace las leyes: aprueba ordenanzas, el presupuesto y los préstamos, y confirma algunos nombramientos."],
    ["at-large", "how", "At-large councillor", "Concejal general", "at-large", null,
      "A councillor elected by the whole city rather than by one district. Chelsea's council has district seats and at-large seats; every voter can vote for the at-large seats.",
      "Un concejal elegido por toda la ciudad y no por un distrito. El concejo de Chelsea tiene puestos por distrito y puestos generales; todos los votantes pueden votar por los generales."],
    ["order", "how", "Order", "Orden", "(?:council )?orders?(?= (?:to|on|requesting|asking|that|for)\\b)(?<!in order)", "órdenes?(?= (?:de|sobre|para|que)\\b)",
      "A request from one or more councillors asking the City Manager or a department to do something or to report back, like fixing a crosswalk or studying traffic on a street. It shows what a councillor is pushing for; the department decides how to answer.",
      "Un pedido de uno o más concejales al Administrador o a un departamento para que haga algo o informe, como arreglar un cruce o estudiar el tráfico de una calle. Muestra lo que impulsa un concejal; el departamento decide cómo responder."],
    ["resolution", "how", "Resolution", "Resolución", "resolutions?", "resoluci(?:ón|ones)",
      "A statement of the council's opinion, such as support for a state bill or congratulations to a team. It doesn't change any law.",
      "Una declaración de la opinión del concejo, como apoyar un proyecto de ley estatal o felicitar a un equipo. No cambia ninguna ley."],
    ["ordinance", "how", "Ordinance", "Ordenanza", "ordinances?", "ordenanzas?",
      "A city law, such as parking rules, zoning or a short-term rental rule. It is voted on more than once (see readings) and then becomes part of the city's code.",
      "Una ley de la ciudad, como reglas de estacionamiento, zonificación o alquileres de corto plazo. Se vota más de una vez (ver lecturas) y luego pasa al código de la ciudad."],
    ["reading", "how", "First and second reading", "Primera y segunda lectura", "(?:first|second|third|final) readings?", "(?:primera|segunda|tercera) lectura",
      "Ordinances and some other measures get more than one vote, often at different meetings. A first-reading vote moves it forward; it isn't adopted until the final vote. That gap is the time to weigh in.",
      "Las ordenanzas y otras medidas reciben más de una votación, a menudo en reuniones distintas. La primera lectura la hace avanzar; no se adopta hasta la votación final. Ese intervalo es el momento para opinar."],
    ["home-rule", "how", "Home-rule petition", "Petición de ley especial (home rule)", "home[- ]rule petitions?", "home[- ]rule|petici(?:ón|ones) .{0,40}Legislatura",
      "A request from the city asking the state Legislature to pass a special law that applies only to Chelsea, for something the city can't do on its own. It starts with a council vote; the Legislature has to pass it and the Governor sign it before it takes effect, which can take months or never happen.",
      "Un pedido de la ciudad a la Legislatura estatal para aprobar una ley especial solo para Chelsea, sobre algo que la ciudad no puede hacer por sí misma. Empieza con un voto del concejo; la Legislatura debe aprobarla y el Gobernador firmarla para que tenga efecto, lo que puede tardar meses o no ocurrir."],
    ["roll-call", "how", "Roll-call vote", "Votación nominal", "roll[- ]calls?(?: votes?)?", "votaci(?:ón|ones) nominal(?:es)?",
      "A vote where each member's name is called and their yes or no is recorded. Votes taken by voice or as \"unanimous\" don't record names, so this site can only show individual votes from roll calls.",
      "Una votación en la que se llama a cada miembro y se registra su sí o no. Las votaciones de viva voz o \"unánimes\" no registran nombres, así que este sitio solo muestra votos individuales de votaciones nominales."],
    ["quorum", "how", "Quorum", "Quórum", "quorum", "quórum",
      "The number of members who must be present to do business, usually a majority. Without a quorum the meeting can't take votes.",
      "El número de miembros que deben estar presentes para decidir, normalmente la mayoría. Sin quórum la reunión no puede votar."],
    ["committee", "how", "Referred to committee", "Remitido a comisión", "referred to (?:the )?committee|committee of the whole|committee on [A-Z][a-z]+", "remitid[oa]s? a (?:la )?comisi[oó]n|comit[eé] plenario",
      "Sent to a smaller group (or the whole council sitting as a committee) to study before a final vote. Items can wait in committee for a long time; it is often where details get worked out.",
      "Enviado a un grupo más pequeño (o al concejo completo como comité) para estudiarlo antes de la votación final. Los asuntos pueden esperar mucho en comisión; ahí suelen definirse los detalles."],
    ["tabled", "how", "Tabled", "Aplazado (tabled)", "tabled|laid on the table", "aplazad[oa]s?",
      "Set aside for now. A tabled item can be taken up again later by a vote, but often isn't.",
      "Dejado de lado por ahora. Un asunto aplazado puede retomarse con una votación, pero a menudo no se retoma."],
    ["reconsider", "how", "Motion to reconsider", "Moción de reconsideración", "motion to reconsider|reconsideration", "reconsideraci(?:ón|ones)",
      "A request to vote again on something just decided, usually made by a member who voted on the winning side, within the time the council's rules allow.",
      "Un pedido para votar de nuevo algo recién decidido, normalmente hecho por un miembro que votó con el lado ganador, dentro del plazo que permiten las reglas del concejo."],
    ["suspend-rules", "how", "Suspension of the rules", "Suspensión de las reglas", "suspen(?:d|sion of) (?:the )?rules", "suspensi[oó]n de (?:las )?reglas",
      "A vote to skip a normal step, for example to take up an item that wasn't on the agenda or to pass something in one night. It usually needs more than a simple majority.",
      "Una votación para saltar un paso normal, por ejemplo para tratar un asunto que no estaba en la agenda o aprobar algo en una sola noche. Suele requerir más que una mayoría simple."],
    ["public-hearing", "meet", "Public hearing", "Audiencia pública", "public hearings?", "audiencias? p[uú]blicas?",
      "A part of a meeting set aside for residents to speak on one specific item, such as a rezoning or a license. It is advertised ahead of time, and comments become part of the record.",
      "Una parte de la reunión reservada para que los vecinos hablen sobre un asunto específico, como un cambio de zonificación o una licencia. Se anuncia con anticipación y los comentarios quedan en el registro."],
    ["public-comment", "meet", "Public comment", "Comentario público", "public (?:comment|speaking|participation)", "comentarios? (?:del )?p[uú]blico|participaci[oó]n p[uú]blica",
      "Time when anyone can speak to the council about any topic. Check the agenda and the city's website for how to sign up or join remotely; you can also send written comments to the City Clerk ahead of time.",
      "Tiempo en que cualquiera puede hablar al concejo sobre cualquier tema. Revisa la agenda y la página de la ciudad para inscribirte o participar a distancia; también puedes enviar comentarios por escrito a la Secretaría antes de la reunión."],
    ["executive-session", "meet", "Executive session", "Sesión ejecutiva", "executive sessions?", "sesi(?:ón|ones) ejecutivas?",
      "A closed part of a meeting, allowed only for reasons the state's Open Meeting Law lists, such as lawsuits, union contracts or buying property. A vote to go into it happens in public.",
      "Una parte cerrada de la reunión, permitida solo por razones que enumera la Ley de Reuniones Abiertas, como juicios, contratos sindicales o compra de propiedades. La votación para entrar se hace en público."],
    ["open-meeting", "meet", "Open Meeting Law", "Ley de Reuniones Abiertas", "open meeting law", "ley de reuniones abiertas",
      "The Massachusetts law that makes meetings of public bodies open to everyone. Meetings must be posted at least 48 hours ahead, not counting weekends and legal holidays, and minutes must be kept.",
      "La ley de Massachusetts que abre a todos las reuniones de los organismos públicos. Deben anunciarse al menos 48 horas antes, sin contar fines de semana ni feriados, y deben llevarse actas."],
    ["minutes", "meet", "Minutes", "Actas", "minutes of the (?:previous )?meeting", "actas? de la reuni[oó]n",
      "The official written record of a meeting: who attended, what was voted and how. They are approved at a later meeting, which is why they appear weeks afterwards.",
      "El registro oficial escrito de una reunión: quién asistió, qué se votó y cómo. Se aprueban en una reunión posterior, por eso aparecen semanas después."],
    ["budget", "money", "Budget", "Presupuesto", "(?:recommended|proposed|operating) budget", "presupuesto (?:recomendado|propuesto|operativo)",
      "The City Manager proposes the year's spending; the council holds hearings and votes on it before July 1, when the fiscal year starts. Under state law the council can cut or reject items but can't add money unless the manager recommends it.",
      "El Administrador propone el gasto del año; el concejo hace audiencias y lo vota antes del 1 de julio, cuando empieza el año fiscal. Por ley estatal el concejo puede recortar o rechazar partidas, pero no añadir dinero salvo que el Administrador lo recomiende."],
    ["fiscal-year", "money", "Fiscal year (FY)", "Año fiscal (FY)", "fiscal years?|\\bFY ?20\\d\\d\\b", "a[ñn]o fiscal",
      "The city's budget year, July 1 to June 30, named for the year it ends: FY2027 runs from July 2026 to June 2027.",
      "El año presupuestario de la ciudad, del 1 de julio al 30 de junio, con el nombre del año en que termina: FY2027 va de julio de 2026 a junio de 2027."],
    ["appropriation", "money", "Appropriation", "Asignación de fondos", "appropriat(?:ion|ions|e|es|ed)\\b", "asignaci(?:ón|ones) de fondos",
      "A council vote that sets aside money for a specific purpose. The city can't spend money that hasn't been appropriated.",
      "Una votación del concejo que reserva dinero para un fin específico. La ciudad no puede gastar dinero que no haya sido asignado."],
    ["free-cash", "money", "Free cash", "Efectivo libre (free cash)", "free cash", "efectivo libre|free cash",
      "Money left over from past budgets (spending that came in under budget plus revenue above estimates), certified each year by the state Department of Revenue. The council has to vote to spend it, often on one-time costs.",
      "Dinero sobrante de presupuestos anteriores (gasto menor y recaudación mayor a lo previsto), certificado cada año por el Departamento de Ingresos del estado. El concejo debe votar para usarlo, a menudo en gastos únicos."],
    ["stabilization", "money", "Stabilization fund", "Fondo de estabilización", "stabilization funds?", "fondos? de estabilizaci[oó]n",
      "The city's savings account for bad years or big projects. Putting money in or taking it out takes a council vote, usually two-thirds.",
      "La cuenta de ahorros de la ciudad para años difíciles o proyectos grandes. Depositar o retirar dinero requiere un voto del concejo, normalmente de dos tercios."],
    ["levy-limit", "money", "Levy limit (Proposition 2½)", "Límite de recaudación (Propuesta 2½)", "levy limit|tax levy|prop(?:osition)? 2(?:½| ?1/2|\\.5)", "l[ií]mite de recaudaci[oó]n|propuesta 2(?:½|\\.5)",
      "State law caps the total property tax a city can collect: it can rise 2.5% a year plus taxes from new construction, and can't exceed 2.5% of the value of all property. Voters can raise it with an override.",
      "La ley estatal limita el total de impuesto a la propiedad que puede cobrar una ciudad: puede subir 2.5% al año más lo de construcciones nuevas, y no puede pasar del 2.5% del valor de toda la propiedad. Los votantes pueden subirlo con un override."],
    ["override", "money", "Override and debt exclusion", "Override y exclusión de deuda", "(?:tax |budget )?override|debt exclusion", "override|exclusi[oó]n de deuda",
      "Ballot votes that let a city collect more property tax than the levy limit. An override raises the limit for good; a debt exclusion raises it only until a specific project is paid off.",
      "Votaciones en las urnas que permiten cobrar más impuesto a la propiedad que el límite. Un override sube el límite de forma permanente; una exclusión de deuda solo hasta pagar un proyecto concreto."],
    ["classification", "money", "Tax classification", "Clasificación de impuestos", "tax classification|residential factor|residential exemption", "clasificaci[oó]n (?:de )?impuestos|factor residencial|exenci[oó]n residencial",
      "Each fall the council votes how to split the property tax between homes and businesses. A residential factor below 1 shifts more of it onto businesses. Some cities also choose a residential exemption, which lowers the bill for owners who live in their home.",
      "Cada otoño el concejo vota cómo repartir el impuesto a la propiedad entre viviendas y negocios. Un factor residencial menor que 1 traslada más a los negocios. Algunas ciudades eligen también una exención residencial, que baja la factura de quienes viven en su propiedad."],
    ["borrowing", "money", "Borrowing (bonds and loan orders)", "Préstamos (bonos y órdenes de préstamo)", "loan orders?|borrowing authorization|bond(?:s|ing)\\b", "pr[eé]stamos?|bonos",
      "Big projects like schools, pipes and streets are paid for by borrowing and repaying over many years. State law requires a two-thirds council vote to authorize borrowing.",
      "Los proyectos grandes, como escuelas, tuberías y calles, se pagan con préstamos que se devuelven en muchos años. La ley estatal exige dos tercios del concejo para autorizar un préstamo."],
    ["chapter-70", "money", "Chapter 70", "Capítulo 70", "chapter 70", "cap[ií]tulo 70",
      "The state's main school-aid formula. It pays most of Chelsea's school budget, so state decisions shape what the schools can spend.",
      "La fórmula principal de ayuda escolar del estado. Paga la mayor parte del presupuesto escolar de Chelsea, así que las decisiones del estado influyen en lo que pueden gastar las escuelas."],
    ["cpa", "money", "Community Preservation Act (CPA)", "Ley de Preservación Comunitaria (CPA)", "community preservation(?: act| fund| committee| funds)?|\\bCPA\\b", "preservaci[oó]n comunitaria",
      "A state law cities can adopt: a small property-tax surcharge plus state matching money, spent on affordable housing, parks and open space, and historic preservation. A local Community Preservation Committee recommends projects and the council approves them.",
      "Una ley estatal que las ciudades pueden adoptar: un pequeño recargo al impuesto a la propiedad más fondos del estado, para vivienda asequible, parques y espacios abiertos, y preservación histórica. Un comité local recomienda proyectos y el concejo los aprueba."],
    ["zba", "land", "Zoning Board of Appeals (ZBA)", "Junta de Apelaciones de Zonificación", "zoning board(?: of appeals)?|\\bZBA\\b", "junta de apelaciones",
      "The board that decides variances and many special permits after a public hearing. Neighbors within a set distance are notified and can speak.",
      "La junta que decide variaciones y muchos permisos especiales tras una audiencia pública. Se avisa a los vecinos cercanos, que pueden hablar."],
    ["planning-board", "land", "Planning Board", "Junta de Planificación", "planning board", "junta de planificaci[oó]n",
      "The board that reviews larger developments' site plans and recommends zoning changes to the council.",
      "La junta que revisa los planos de desarrollos grandes y recomienda cambios de zonificación al concejo."],
    ["variance", "land", "Variance", "Variación (variance)", "variances?", "varianzas?|variaci[oó]n(?: de zonificaci[oó]n)?",
      "Permission to break a size rule (height, setback, lot size) because of a hardship particular to that piece of land. It is meant to be the exception, not a way around zoning.",
      "Permiso para no cumplir una regla de tamaño (altura, retiro, tamaño del lote) por una dificultad propia de ese terreno. Debe ser la excepción, no una forma de evitar la zonificación."],
    ["special-permit", "land", "Special permit", "Permiso especial", "special permits?", "permisos? especial(?:es)?",
      "Some uses are allowed in a zone only with a special permit, granted after a hearing if the board finds the project fits the neighborhood.",
      "Algunos usos se permiten en una zona solo con un permiso especial, otorgado tras una audiencia si la junta considera que el proyecto encaja en el barrio."],
    ["rezoning", "land", "Rezoning", "Cambio de zonificación", "rezon(?:ing|e|ed)", "cambiar la zonificaci[oó]n|cambio de zonificaci[oó]n|rezonificaci[oó]n",
      "Changing what can be built where, by amending the zoning map or rules. It is an ordinance, so it gets a public hearing and more than one council vote.",
      "Cambiar qué se puede construir y dónde, modificando el mapa o las reglas de zonificación. Es una ordenanza, así que tiene audiencia pública y más de una votación."],
    ["rent-stabilization", "land", "Rent stabilization", "Estabilización de alquileres", "rent (?:stabilization|control)", "estabilizaci[oó]n de (?:los )?alquileres|control de (?:los )?alquileres",
      "Limits on how much rent can go up each year. A 1994 statewide ballot vote ended rent control in Massachusetts, so since then a city has needed the Legislature's approval (often asked for with a home-rule petition) or a change in state law. State rules can change, so check the current law.",
      "Límites a cuánto puede subir el alquiler cada año. Una votación estatal de 1994 terminó con el control de alquileres en Massachusetts; desde entonces una ciudad necesita la aprobación de la Legislatura (a menudo con una petición de ley especial) o un cambio de ley estatal. Las reglas pueden cambiar, así que revisa la ley vigente."],
    ["raft", "land", "RAFT", "RAFT", "\\bRAFT\\b", "\\bRAFT\\b",
      "Residential Assistance for Families in Transition: state help with back rent, utilities or moving costs, up to $7,000 in 12 months in FY2026. Apply online or through Metro Housing|Boston.",
      "Asistencia Residencial para Familias en Transición: ayuda del estado con alquiler atrasado, servicios o mudanza, hasta $7,000 en 12 meses en el año fiscal 2026. Se solicita en línea o con Metro Housing|Boston."]
  ];
  const GROUPS = { how: L("How the council works", "Cómo funciona el concejo"), meet: L("Meetings and your rights", "Reuniones y tus derechos"), money: L("Money and taxes", "Dinero e impuestos"), land: L("Land, building and housing", "Terrenos, construcción y vivienda") };
  window.cpGlossary = { terms: G.map(([k, g, en, es, pe, ps, de, ds]) => ({ k, g, name: ES ? es : en, def: ES ? ds : de, en, es })), groups: GROUPS };
  let off = false; try { off = localStorage.getItem("cp-gloss") === "off"; } catch (e) {}
  if (off || document.body.dataset.nogloss !== undefined) return;

  const pats = G.map(([k, , , , pe, ps]) => [k, (ES ? ps : pe) || pe]).filter((x) => x[1]);
  const RE = new RegExp(pats.map(([k, p]) => `(${p})`).join("|"), "iu"), used = new Set();
  const SKIP = /^(A|BUTTON|INPUT|TEXTAREA|SELECT|SCRIPT|STYLE|ABBR|H1|CODE|LABEL|OPTION|SVG|TEXT|SUMMARY)$/;
  const WORD = /[\p{L}\p{N}]/u;
  function wrapIn(root) {
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode(n) {
      if (!n.nodeValue || n.nodeValue.length < 4) return NodeFilter.FILTER_REJECT;
      for (let p = n.parentElement; p && p !== root.parentElement; p = p.parentElement) if (SKIP.test(p.tagName) || p.dataset.nogloss !== undefined || p.classList.contains("gl-pop")) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT; } });
    const nodes = []; for (let n; (n = tw.nextNode()); ) nodes.push(n);
    for (let n of nodes) {
      for (let guard = 0; n && guard < 6; guard++) {
        const t = n.nodeValue, m = RE.exec(t); if (!m) break;
        const gi = m.slice(1).findIndex((x) => x !== undefined), key = pats[gi][0], s = m.index, e = s + m[0].length;
        const before = t[s - 1], after = t[e];
        if (used.has(key) || (before && WORD.test(before)) || (after && WORD.test(after))) {
          // skip this occurrence and keep looking after it
          const rest = n.splitText(e); n = rest; continue;
        }
        used.add(key);
        const mid = n.splitText(s), rest = mid.splitText(m[0].length), ab = document.createElement("abbr");
        ab.className = "gl"; ab.tabIndex = 0; ab.dataset.g = key; ab.setAttribute("role", "button"); ab.setAttribute("aria-haspopup", "dialog");
        ab.textContent = mid.nodeValue; mid.replaceWith(ab); n = rest;
      }
    }
  }
  const roots = () => [...document.querySelectorAll("[data-gloss]")].concat(document.querySelector("[data-gloss]") ? [] : [document.querySelector("main")].filter(Boolean));
  let timer = null, obs = null;
  function run() { if (obs) obs.disconnect(); try { roots().forEach(wrapIn); } catch (e) {} if (obs) roots().forEach((r) => obs.observe(r, { childList: true, subtree: true })); }
  obs = new MutationObserver((recs) => { if (recs.some((r) => [...r.addedNodes].some((x) => x.nodeType === 1 || x.nodeType === 3))) { clearTimeout(timer); timer = setTimeout(run, 350); } });
  run();

  // the explanation that opens under a term
  const pop = document.createElement("div"); pop.className = "gl-pop"; pop.setAttribute("role", "dialog"); pop.hidden = true; document.body.appendChild(pop);
  let openFor = null;
  function show(ab) {
    const T = window.cpGlossary.terms.find((x) => x.k === ab.dataset.g); if (!T) return;
    pop.innerHTML = `<b>${T.name}</b><p>${T.def}</p><a href="/glossary.html#${T.k}">${L("All terms", "Todos los términos")} →</a>`;
    pop.hidden = false; openFor = ab;
    const r = ab.getBoundingClientRect(), w = Math.min(340, window.innerWidth - 24);
    pop.style.width = w + "px"; pop.style.left = Math.max(12, Math.min(window.innerWidth - w - 12, r.left + window.scrollX - 20)) + "px";
    const below = r.bottom + window.scrollY + 6, h = pop.offsetHeight;
    pop.style.top = (r.bottom + h + 12 > window.innerHeight && r.top > h + 12 ? r.top + window.scrollY - h - 6 : below) + "px";
  }
  const hide = () => { pop.hidden = true; openFor = null; };
  document.addEventListener("click", (e) => { const ab = e.target.closest && e.target.closest("abbr.gl"); if (ab) { e.preventDefault(); openFor === ab ? hide() : show(ab); } else if (!pop.contains(e.target)) hide(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") hide(); else if ((e.key === "Enter" || e.key === " ") && document.activeElement && document.activeElement.matches("abbr.gl")) { e.preventDefault(); show(document.activeElement); } });
  window.addEventListener("resize", hide);
})();
