const icons={
cards:'M9 5l11 2-2 15L7 20zM6 17l-4-1L5 2l10 2m-1 6-3 3 2 3 3-3z',
story:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
person:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21c0-10 16-10 16 0',
orbit:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM4 12c-9 9 9 4 15-1 4-3 4-5 0-4',
film:'M3 5h18v14H3zM3 9h18M8 5 6 9m8-4-2 4m8-4-2 4',
spark:'M11 3Q12 12 20 13 12 14 11 22 10 14 2 13 10 12 11 3ZM19 2v6m-3-3h6',
chain:'M3 4h5v5H3zM16 15h5v5h-5zM8 6h8a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h8',
shuffle:'M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
pin:'m14 2 8 8-3 1-5 5-1 5-10-10 5-1 5-5ZM3 21l5-5',
lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
shelf:'M3 4h5v16H3zM8 4h5v16H8zm6 2 4-1 4 14-4 1z',

multi:'M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3M8 12l3 3 5-6',
select:'M4 3 20 12 13 14 10 21Z',
hand:'M8 12V5a1.6 1.6 0 0 1 3.2 0v6-7.6a1.6 1.6 0 1 1 3.2 0V11 5a1.6 1.6 0 0 1 3.2 0v7-4a1.6 1.6 0 0 1 3.2 0v6c0 5-3.2 8-7.8 8-3.8 0-5.4-1.7-7-4l-3.5-5c-1.3-2.2.9-4.2 2.8-2.4L8 13.5Z',
note:'M5 3h14q2 0 2 2v9l-7 7H5q-2 0-2-2V5q0-2 2-2ZM14 21v-5q0-2 2-2h5M7 9h6M10 6v6',
pen:'m4 15 12-12q1.5-1.5 3 0l2 2q1.5 1.5 0 3L9 20l-6 1 1-6ZM14 5l5 5M4 15l5 5',
line:'M3 19C14 19 8 5 20 5m-4-4 4 4-4 4',
text:'M4 7V4h16v3M12 4v16m-4 0h8',
erase:'m3 13 10-10q1-1 2 0l6 6q1 1 0 2L11 21H9l-6-6q-1-1 0-2ZM7 9l8 8M11 21h10',
undo:'M9 5 3 11l6 6M3 11h11q7 0 7 8',
redo:'m15 5 6 6-6 6m6-6H10q-7 0-7 8',
export:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
upload:'M12 15V3m-5 5 5-5 5 5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
cloud:'M6 18a4.8 4.8 0 0 1-1-9.5 7 7 0 0 1 13.4 1 4.4 4.4 0 0 1-.4 8.6M9 15l2.2 2.2L16 12',
down:'m6 9 6 6 6-6',less:'M5 12h14',more:'M5 12h14m-7-7v14',
fit:'M3 9V5q0-2 2-2h4m6 0h4q2 0 2 2v4m0 6v4q0 2-2 2h-4M9 21H5q-2 0-2-2v-4',
help:'M9 8a3.3 3.3 0 1 1 5 3q-2 1.2-2 3m0 3.6v.3M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
close:'M6 6l12 12M18 6 6 18',del:'M3 6h18m-13 0V3h8v3M5 6l1 14q0 1 2 1h8q2 0 2-1l1-14M10 10v7m4-7v7',
bind:'M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2',
free:'M8 8 3 13a5 5 0 0 0 7 7l2-2M16 16l5-5a5 5 0 0 0-7-7l-2 2M3 3l18 18',
arrow:'M3 12h18m-6-6 6 6-6 6',
label:'M5 3h14q2 0 2 2v11q0 2-2 2H9l-6 4V5q0-2 2-2Zm3 6h8m-8 4h5',
copy:'M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2ZM4 16q-1 0-1-2V5q0-2 2-2h9q2 0 2 1',
tick:'M4 12l5 5L20 6',board:'M3 4h18v16H3zM10 4v16M10 12h11'
}
function icon(name,size=21){
 return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke="currentColor" fill="'+(name==='select'?'currentColor':'none')+'" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>'
}
// Original pen-and-ink stickers. Each one travels with its note.
const drawings={
sea:`<path d="M8 68Q60 66 107 68T198 67M24 75l24-1m20 4 36-2m14-2h26m14 3 20-1M45 84l19-1m22 4 29-2m20-2 14-1"/>
<path fill="#ffb351" d="M72 66a29 29 0 1 1 58 0Z"/>
<path d="M98 26V13m14 15 4-11m8 19 10-10m-3 20 11-4M84 29l-5-9M71 38l-8-8m2 20-11-5M30 30q7-3 12 4 2-7 9-7m101-6q5-1 7 4 2-5 8-5"/>
<path fill="#fffdf2" d="m152 61 11-23 1 23Zm17-1-1-17 12 17Z"/><path d="M147 61h38l-6 6h-26zM28 66l12-12 10 5 13-7 18 15" fill="#fff2a4"/>
<path d="m96 71 11-1m-20 4 10-.5m11 6 12-.5" stroke="#ee8e3c"/>`,
town:`<path fill="#fff5e5" d="m20 61 6-35 16-1 7 36Z"/><path d="m25 34 18-5 1 8-21 5zm-3 15 24-6 1 8-26 6Z" fill="#fa7865"/>
<path d="M21 26h26M25 25V13h18v12M33 13v12m-13-12L33 3l15 10Z" fill="#f2836d"/><path d="M33 3V0M16 18 5 15m11 7L3 24m49-6 10-4m-9 9 10 1M5 65l8-6 7 2 7-5 9 5 12-4 12 7M4 70q5 4 12 0t13 0 14 0 14 0"/>`,
mail:`<g transform="rotate(-11 38 36)"><rect x="6" y="18" width="64" height="44" rx="3" fill="#fff9f3"/><path d="m7 20 30 23 32-23M7 60l22-22m40 22L47 38"/><path d="M38 36c-9-12-22 2 0 15 22-15 8-26 0-15Z" fill="#ff898f"/></g><path d="m62 5 2-5m4 9 6-5m-3 11 6-2"/>`,
train:`<g transform="rotate(-10 40 35)"><path d="M3 16h73v14q-11 6 0 12v14H3V42q12-6 0-12Z" fill="#fffcf0"/><path d="M56 17v5m0 5v6m0 5v6m0 5v6M15 46h29M14 24h18m-18 5h10"/><path d="m40 22 2 5 6 1-4 4 1 6-5-3-6 3 2-6-5-4 6-1Z" fill="#ffcc58"/></g>`,
leaf:`<path d="M12 67Q28 47 56 20M30 46Q7 44 13 19q20 6 17 27ZM38 37Q36 6 66 6q-3 23-28 31ZM25 53q17-21 42-7-16 21-42 7Z" fill="#8bcd91"/><path d="m19 30 11 16m-5 7 28-5M50 24l8-9"/>`
}
function drawing(key){
 return '<svg class="art" viewBox="'+(key==='sea'?'0 0 206 94':'0 0 80 76')+'" fill="none" stroke="#303038" stroke-width="'+(key==='sea'?2.6:3.1)+'" stroke-linecap="round" stroke-linejoin="round">'+drawings[key]+'</svg>'
}
const accents={
town:'<path d="m5 31-18-5M10 20-5 6m27 6L17-5" stroke="#35333c"/>',
mail:'<path d="M8 22Q24 20 27 2q2 19 17 20-16 4-17 20Q23 25 8 22Zm32 23q9-1 11-12 1 10 10 12-10 2-11 12-1-10-10-12Z" fill="#ffdb64" stroke="#33323a"/>',
leaf:'<path d="M5 20q8-10 15-1t15-1q8-10 15-1t15-1M7 31q8-10 15-1t15-1q8-10 15-1t15-1" stroke="#51ad91"/>'
}
