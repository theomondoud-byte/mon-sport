import test from 'node:test';
import assert from 'node:assert/strict';
import {lookupMedia,normalizeMedia,isVideoUrl} from '../social-media.js';
import {renderBlocks} from '../news-view.js';

const id='2134388461100838948';
const photo='https://pbs.twimg.com/media/photo.jpg';
const clip='https://video.twimg.com/ext_tw_video/123/pu/vid/avc1/1280x720/goals.mp4?tag=12';

test('Un média du relais suffit et une même publication ne déclenche pas plusieurs appels',async()=>{
 const cache=new Map(),calls=[];
 const options={
  relay:async ids=>{calls.push(ids);return {[id]:{media:[{type:'img',src:photo}]}};},
  fetchFn:async url=>calls.push(url)
 };
 await lookupMedia([id,id,'../abc'],cache,options);
 await lookupMedia([id],cache,options);
 assert.deepEqual(calls,[[id]]);
 assert.deepEqual(cache.get(id).media,[{type:'img',src:photo}]);
});

test('Le lecteur FFL récupère la vidéo si le relais est vide, avec une qualité adaptée au mobile',async()=>{
 const cache=new Map(),calls=[];
 await lookupMedia([id],cache,{
  relay:async()=>({[id]:{media:[]}}),
  fetchFn:async(url,options)=>{
   calls.push([url,options.referrerPolicy,options.credentials]);
   return Response.json({tweet:{media:{all:[{type:'video',thumbnail_url:photo,variants:[
    {url:clip,bitrate:2100000},{url:clip.replace('720','1080'),bitrate:4500000},
    {url:clip.replace('720','360'),bitrate:488000},{url:'https://example.net/test.mp4',bitrate:2200000}
   ]}]}}});
  }
 });
 assert.deepEqual(calls,[['https://api.fxtwitter.com/status/'+id,'no-referrer','omit']]);
 assert.deepEqual(cache.get(id).media,[{type:'video',src:clip,poster:photo}]);
 const html=renderBlocks([{type:'tweet',id,lines:['Doublé']}],String,cache);
 assert.match(html,/news-body-video/);
 assert.ok(html.includes('https://x.com/i/status/'+id));
 assert.doesNotMatch(html,/data-tweet-id/);
});

test('Les échecs restent temporaires et les médias inconnus sont ignorés',async()=>{
 const cache=new Map(),relay=async()=>{throw Error('Indisponible');};
 await lookupMedia([id],cache,{relay,fetchFn:async()=>new Response(null,{status:503})});
 assert.ok(!cache.has(id));
 await lookupMedia([id],cache,{relay,fetchFn:async url=>url.includes('vxtwitter')?
  Response.json({media_extended:[{type:'photo',url:photo}]}):Response.json({})});
 assert.equal(cache.get(id).media[0].src,photo);
 assert.deepEqual(normalizeMedia([{type:'img',src:'https://pbs.twimg.com.example.net/bad'}]).media,[]);
 assert.equal(isVideoUrl('https://video.twimg.com.example.net/file.mp4'),false);
 assert.equal(isVideoUrl('http://video.twimg.com/file.mp4'),false);
});
