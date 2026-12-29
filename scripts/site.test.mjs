import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {load} from 'cheerio';
import {build,pages,origin} from './build.mjs';
test('Published pages have complete metadata and one main heading',()=>{
  const site=build();
  for(const file of Object.keys(pages)){
    const $=load(readFileSync(join(site,file),'utf8'));
    assert.equal($('h1').length,1,file);
    assert.equal($('html').attr('lang'),'es');
    assert.ok($('meta[name="description"]').attr('content').length>60,file);
    assert.equal($('script[src^="http"]').length,0,file);
    if(file!=='404.html'){
      assert.equal($('link[rel="canonical"]').attr('href'),`${origin}/${file==='index.html'?'':file}`);
      assert.ok(JSON.parse($('script[type="application/ld+json"]').text())['@graph'].length>=4);
    }
    assert.ok(!$.html().includes('fonts.googleapis.com'));
  }
});

test('Every published Discord invitation uses the official community link',()=>{
  const site=build(),invite='https://discord.gg/tecno-bros-885235460178342009';
  let invitations=0;
  for(const file of Object.keys(pages)){
    const $=load(readFileSync(join(site,file),'utf8'));
    $('a[href]').each((_,element)=>{
      const href=$(element).attr('href'),url=new URL(href,origin);
      if(url.hostname==='discord.gg'||(['discord.com','discordapp.com'].includes(url.hostname)&&url.pathname.startsWith('/invite/'))){
        invitations++;assert.equal(href,invite,file);
      }
    });
  }
  assert.ok(invitations>=Object.keys(pages).length);
});

test('Home opens the 2.0.4 preview and keeps the published version on Google Play',()=>{
  const site=build();
  const home=load(readFileSync(join(site,'index.html'),'utf8'));
  const news=load(readFileSync(join(site,'novedades.html'),'utf8'));
  const article=news('.release').first();
  assert.equal(article.attr('id'),'v2-0-4');
  assert.equal(article.find('h2').text(),'✨ Novedades de PresenceX 2.0.4');
  assert.match(article.find('.release-version').text(),/Próxima versión/);
  assert.equal(article.find('time').attr('datetime'),'2026-12-29');
  assert.equal(article.find('li').length,22);
  assert.equal(article.find('a').length,0);
  assert.match(news('title').text(),/2\.0\.4/);
  assert.equal(home('.news-row > a').attr('href'),'novedades.html#'+article.attr('id'));
  assert.equal(home('.news-date').attr('datetime'),article.find('time').attr('datetime'));
  assert.equal(home('.news-row h3').text(),article.find('h2').text());
  assert.match(home('.news-row p').text(),/próxima versión/);
  assert.match(article.text(),/Estudio, Partida, Música y Descanso/);
  assert.match(article.text(),/Battly y AniList/);
  const download=load(readFileSync(join(site,'descargar.html'),'utf8'));
  const app=JSON.parse(home('script[type="application/ld+json"]').text())['@graph'].find(item=>item['@type']==='SoftwareApplication');
  assert.equal(app.softwareVersion,'2.0.3');
  assert.ok(download('.page-hero-meta').text().includes(app.softwareVersion));
  assert.ok(download('.requirement span').toArray().some(el=>download(el).text()===app.softwareVersion));
  assert.equal(news('#v2-0-3').length,1);
  assert.equal(news('#v2-0-3 a').attr('href'),app.downloadUrl);
  assert.match(news('#v2-0-3').text(),/AniList/);
  assert.equal(news('#v2-0-2').length,1);
  assert.match(news('#v2-0-1').text(),/Battly Mobile/);
});
