export const themes=[
 ["ocean","Ocean","#255fc8","#a9c9ff"],
 ["midnight","Midnight","#171d36","#9277fa"],
 ["royal","Royal","#7544c9","#d6c2ff"],
 ["forest","Forest","#16634e","#a3dcc1"],
 ["sunset","Sunset","#b54c21","#ffd0a1"],
 ["crimson","Crimson","#a92e54","#fac4d6"],
 ["electric","Electric Blue","#174ccf","#68dcff"],
 ["arctic","Arctic","#13738e","#a4e9fa"],
 ["lagoon","Lagoon","#087e81","#97f4df"],
 ["emerald","Emerald","#087b46","#91e9ab"],
 ["sage","Sage","#487a5c","#c7e8ae"],
 ["lime","Lime","#53720b","#d9f977"],
 ["gold","Gold","#9a6b00","#ffe398"],
 ["amber","Amber","#a15308","#ffd17a"],
 ["coral","Coral","#bc4a45","#ffc0a8"],
 ["rose","Rose","#aa3b7a","#ffbadd"],
 ["orchid","Orchid","#9836b7","#f0b6ff"],
 ["lavender","Lavender","#6653ba","#ddd5ff"],
 ["slate","Slate","#4b607a","#c2d4eb"],
 ["espresso","Espresso","#795044","#e8c8b1"],
 ["obsidian","Obsidian","#222936","#a9bccd"],
 ["neon","Neon","#182e2d","#68ffc8"],
 ["galaxy","Galaxy","#34205b","#ef96ff"],
 ["deepsea","Deep Sea","#123853","#78dfff"],
 ["ember","Ember","#4e2520","#ffb17b"],
 ["aurora","Aurora","#273665","#a6f5cb"],
 ["cherry","Cherry Night","#411d32","#ff9bb9"],
 ["retro","Retro","#394069","#f8ce69"]
] as const;
export type Theme=typeof themes[number][0];
export const palette=themes.map(t=>t[0]);
export function validTheme(value:unknown):Theme{return palette.includes(value as Theme)?value as Theme:"ocean";}
export const darkThemes=new Set<Theme>(["midnight","obsidian","neon","galaxy","deepsea","ember","aurora","cherry","retro"]);
