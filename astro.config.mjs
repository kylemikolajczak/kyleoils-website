import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { writeFileSync, rmSync } from 'node:fs';
const offline = process.argv.includes('offline');
export default defineConfig({
  site:'https://kyleoils.com',output:'static',trailingSlash:'always',
  build:{inlineStylesheets:'always'},server:{host:'127.0.0.1',port:4381},
  integrations:[
    sitemap({filter:(page)=>{const path=new URL(page).pathname;return path!=='/'&&!/(?:^|\/)404(?:\/|\.html|$)/.test(path)&&!/^\/(?:de\/wissen|en\/knowledge)\/.+/.test(path)}}),
    {name:'kyle-release-mode',hooks:{'astro:build:done':({dir})=>{
      if(offline){writeFileSync(new URL('robots.txt',dir),'User-agent: *\nDisallow: /\n');rmSync(new URL('_redirects',dir),{force:true});}
    }}}
  ]
});
