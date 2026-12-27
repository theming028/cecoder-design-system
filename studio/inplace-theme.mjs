// Scope the compiled Nova stylesheet without overwriting host variables. For reviewed local HTML only.
export function inplaceTheme(css,source){
 const host=new Set(source.match(/--[\w-]+(?=\s*:)/g)||[])
 const clashes=new Map([...new Set(css.match(/--[\w-]+(?=\s*:)/g)||[])].filter(n=>host.has(n)).map(n=>[n,'--ce-nova-'+n.slice(2)]))
 for(const alias of clashes.values())if(host.has(alias)||css.includes(alias+':'))throw Error('Token collision '+alias)
 const scoped=css.replace(/--[\w-]+/g,n=>clashes.get(n)||n)
 const roots=[...scoped.matchAll(/(?:^|(?<=[{}]))((?::root(?:\.dark)?|\.dark)(?:,:host)?)\{([^{}]+)\}/g)].map(m=>m[1]+'{'+m[2].split(';').filter(s=>s.trim().startsWith('--')).join(';')+'}').join('\n')
 for(const selector of [':root',':root.dark'])if(!roots.includes(selector+'{')||!roots.split('\n').some(row=>row.startsWith(selector+'{')&&row.includes('--foreground:')))throw Error('Missing theme '+selector)
 return {css:roots+'\n@scope ([data-ce-live],.ce-choice-surface){'+scoped+'}',aliases:Object.fromEntries(clashes)}
}
