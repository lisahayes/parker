(function () {
  'use strict';
  const gallonPerCubicFoot = 7.48052;
  const number = new Intl.NumberFormat('en-US', {maximumFractionDigits: 3});
  const dollars = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'});
  const format = value => value > 0 && value < .001 ? 'less than 0.001' : number.format(value);
  const seasonal = value => value === 'winter' ? 'If the observation was during a winter billing period, ask your own supplier how it handles sewer averaging or leak adjustments. No sewer effect is estimated here.' : value === 'other' ? 'Ask your own supplier about its bill and leak adjustment policy; this result makes no sewer or billing assumption.' : '';
  const yn = value => value === 'yes';
  function result(head, ...notes) { return {head, notes}; }
  function meter(values) {
    const earlier = Number(values.earlier), later = Number(values.later);
    const duration = Number(values.hours) + Number(values.minutes) / 60;
    if (duration <= 0) return result('Enter a positive time between observations.');
    if (later < earlier) return result('The later reading is lower.', 'Check dates, register units, rollover, replacement or transcription with your supplier. This comparison does not assume a rollover or subtract usage from a bill.');
    if (later === earlier) return result('No change was visible for this interval.', 'That does not rule out an intermittent, very small or separately metered loss.');
    const gallons = (later - earlier) * ({gal:1, cf:gallonPerCubicFoot, hcf:gallonPerCubicFoot * 100}[values.units]);
    const hourly = gallons / duration;
    return result(format(gallons) + ' gallons of observed change.', 'Average during this interval: ' + format(hourly) + ' gallons per hour.', 'If that pace continued for 24 hours: ' + format(hourly * 24) + ' gallons. This is a projection, not measured daily use. Check whether the interval included appliances, irrigation or shared use.', seasonal(values.season));
  }
  function cost(values) {
    const rate = values.rate === '' ? null : Number(values.rate);
    const dayPerFixture = values.kind === 'drip' ? Number(values.drips) * 1440 / 15140 : values.kind === 'toilet' ? Number(values.daily) : Number(values.hourly) * Number(values.dailyHours);
    const volume = dayPerFixture * Number(values.count), month = volume * 30;
    return result(format(volume) + ' gallons per day, ' + format(month) + ' in 30 days.',
      values.kind === 'drip' ? 'A drip count uses the original approximation of 15,140 small drops per US gallon and assumes the same pace all day. Real drop sizes and active time differ.' : 'The projection assumes the same duration and rate every day. Use separate calculations if fixtures or zones have different rates.',
      rate === null ? 'No water rate was entered. This is a volume estimate only.' : 'At your entered rate: ' + dollars.format(volume * rate / 1000) + ' per day and ' + dollars.format(month * rate / 1000) + ' for 30 days. Water volume charge only, excluding fixed charges, tier changes, sewer and repairs.', seasonal(values.season));
  }
  const waterClues = [['bill','higher billed use'],['sound','running-water sound'],['meter','meter movement']];
  const otherClues = [['warm','a warm floor spot'],['floor','damp or changed flooring'],['pressure','pressure changes'],['cracks','cracks or sticking doors'],['yard','a wet yard patch'],['age','age and material history']];
  function slab(values) {
    const water = waterClues.filter(([key]) => yn(values[key])).map(x=>x[1]);
    const other = otherClues.filter(([key]) => yn(values[key])).map(x=>x[1]);
    if (!water.length && !other.length) return result('No reported yes answers.', 'These answers do not rule out a leak or confirm the floor is safe. Leave unknowns as unknown. If you have new or spreading damage, keep clear of the affected area and get help.');
    return result(water.length ? 'Check the reported water-use clues.' : 'The reported observations do not identify a source.',
      water.length ? 'Water-use clues reported: ' + water.join(', ') + '. Confirm intended use and exact timing before linking a meter change to any particular line.' : '',
      other.length ? 'Other observations: ' + other.join(', ') + '. These can also have causes unrelated to a pressurized slab line.' : '',
      'Do not open a slab based on a checklist. Report the history and, if it is safe and practical, verify what the meter did while connected equipment was idle.');
  }
  function freeze(values) {
    const ambient = Number(values.temp), wind = values.wind === '' ? null : Number(values.wind);
    const below = ambient < 32, at = ambient === 32;
    const exposure = {inside:'A reliably heated room is a different setting from hidden cavities or a wall with a draft. Verify the area around the actual pipe.', wall:'A pipe near an exterior wall may see colder local air than the room thermostat shows.', unheated:'Unheated areas can track outdoor conditions. Check the actual exposure and use guidance for your building.', outdoor:'Unheated outdoor connections can be directly exposed. Confirm the actual arrangement rather than judging it from an indoor thermostat.', unknown:'You do not know the actual pipe location. Start by checking with the responsible occupant or provider.'}[values.location];
    return result(below ? 'The entered outdoor low is below freezing.' : at ? 'The entered outdoor low is at the freezing point of water.' : 'The entered outdoor low is above freezing, but check the actual pipe area.',
      exposure, wind !== null && wind > 0 ? 'Air movement can cool an exposed pipe faster toward the actual air temperature. Human wind chill is not the temperature of a pipe.' : 'No positive wind speed was entered. The form cannot assume the pipe is protected from drafts.',
      yn(values.insulation) ? 'Insulation can slow heat loss. It does not make a pipe immune to freezing.' : 'Insulation may be absent or unknown; do not rely on it as protection.',
      yn(values.heat) ? 'Heat and running water may change exposure, but this answer is not a safety clearance. Follow guidance for the specific property and utility.' : 'Do not treat an entered temperature as a guarantee. Follow guidance for your home, and seek help if water flow stops or a break is suspected.');
  }
  const calculators = {meter, cost, slab, freeze};
  for (const form of document.querySelectorAll('[data-pr-form]')) {
    const calculate = calculators[form.dataset.prForm];
    if (!calculate) continue;
    const output = form.querySelector('[role=status]');
    const show = function () {
      const chosen = form.elements.namedItem('kind');
      for (const item of form.querySelectorAll('[data-mode]')) {
        item.hidden = !item.dataset.mode.split(' ').includes(chosen.value);
        for (const control of item.querySelectorAll('input')) control.disabled = item.hidden;
      }
    };
    const clear = () => { output.replaceChildren(); output.hidden = true; };
    form.addEventListener('change', show); form.addEventListener('input', clear);
    form.addEventListener('reset', () => { clear(); queueMicrotask(show); });
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const answer = calculate(Object.fromEntries(new FormData(form)));
      const title = document.createElement('strong'); title.textContent = answer.head;
      output.replaceChildren(title);
      for (const text of answer.notes.filter(Boolean)) {const p = document.createElement('p'); p.textContent = text; output.appendChild(p);}
      output.hidden = false;
    });
    show();
  }
})();
