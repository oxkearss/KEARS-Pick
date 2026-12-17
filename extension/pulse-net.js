// Passive read-only observer for X timeline GraphQL responses.
// Extracts public engagement counts (views, bookmarks, likes, reposts, replies)
// so velocity badges keep working when X hides views from the timeline DOM.
(() => {
  'use strict';
  if (window.__kearsPickNet) return;
  window.__kearsPickNet = true;

  const API_RE = /\/i\/api\/(?:graphql|2)\/|\/2\/timeline\//i;
  const cache = new Map();
  const MAX = 2000;

  function isPromoted(obj) {
    if (!obj || typeof obj !== 'object') return false;
    const item = obj.content?.itemContent || obj.itemContent || obj;
    return /^promoted-/i.test(String(obj.entryId || '')) || !!item.promotedMetadata || !!item.promoted_metadata;
  }

  function authorOf(tweet,legacy){
    const u=tweet.core?.user_results?.result;
    if(!u||u.privacy?.protected||u.legacy?.protected||tweet.limitedActionResults?.reason==='Protected')return null;
    const l=u.legacy||{},r=u.relationship_perspectives||{};
    const user=String(u.core?.screen_name||l.screen_name||'').toLowerCase();
    const uid=String(u.rest_id||legacy.user_id_str||'');
    if(!/^[a-z0-9_]{1,15}$/.test(user)||!/^\d{1,24}$/.test(uid))return null;
    return {user,uid,fans:l.followers_count??u.public_metrics?.followers_count,
      following:l.friends_count??u.public_metrics?.following_count,
      created:Date.parse(u.core?.created_at||l.created_at)||0,
      bio:String(l.description||u.profile_bio?.description||'').slice(0,300),
      follows:r.followed_by??l.followed_by,followed:r.following??l.following,
      quotes:legacy.quote_count,
      kind:legacy.retweeted_status_result||legacy.retweeted_status_id_str?'repost':
        legacy.in_reply_to_status_id_str||legacy.in_reply_to_user_id_str?'reply':
        legacy.is_quote_status||tweet.quoted_status_result?'quote':
        legacy.is_quote_status===false?'post':'unknown'};
  }

  function extract(result) {
    const tweet = result?.tweet || result;
    const legacy = tweet?.legacy;
    if (!legacy || legacy.promotedMetadata || tweet.promotedMetadata) return null;
    const id = String(tweet.rest_id || legacy.id_str || '');
    if (!/^\d{1,24}$/.test(id)) return null;
    const views = tweet.views?.count != null ? parseInt(tweet.views.count, 10) : NaN;
    const item = {
      id,author:authorOf(tweet,legacy),
      views: Number.isFinite(views) && views >= 0 ? views : null,
      likes: Number.isFinite(legacy.favorite_count) ? legacy.favorite_count : null,
      retweets: Number.isFinite(legacy.retweet_count) ? legacy.retweet_count : null,
      replies: Number.isFinite(legacy.reply_count) ? legacy.reply_count : null,
      bookmarks: Number.isFinite(legacy.bookmark_count) ? legacy.bookmark_count : null,
      date: legacy.created_at ? (Date.parse(legacy.created_at) || 0) : 0
    };
    return (item.author || item.views !== null || item.bookmarks !== null) ? item : null;
  }

  function walk(obj, out) {
    if (!obj || typeof obj !== 'object' || isPromoted(obj)) return;
    const res = obj.tweet_results?.result || obj.tweetResult?.result || obj.tweetResults?.result;
    if (res) {
      const item = extract(res);
      if (item) out.push(item);
    }
    if (Array.isArray(obj)) {
      for (let i = 0; i < obj.length; i++) walk(obj[i], out);
    } else {
      const keys = Object.keys(obj);
      for (let i = 0; i < keys.length; i++) {
        const val = obj[keys[i]];
        if (val && typeof val === 'object') walk(val, out);
      }
    }
  }

  function publish(items) {
    if (!items.length) return;
    const batch = [];
    for (const item of items) {
      const prev = cache.get(item.id);
      const merged = prev ? {
        id: item.id,author:item.author,
        views: item.views ?? prev.views,
        likes: item.likes ?? prev.likes,
        retweets: item.retweets ?? prev.retweets,
        replies: item.replies ?? prev.replies,
        bookmarks: item.bookmarks ?? prev.bookmarks,
        date: item.date || prev.date
      } : item;
      cache.set(item.id, merged);
      batch.push(merged);
      if (cache.size > MAX) cache.delete(cache.keys().next().value);
    }
    try {
      window.postMessage({ __kearsPickMetrics: 1, items: batch }, location.origin);
    } catch {}
  }

  function inspectText(text) {
    if (!text || text.length < 20 || !text.includes('legacy')) return;
    try {
      const json = JSON.parse(text);
      const found = [];
      walk(json, found);
      if (found.length) publish(found);
    } catch {}
  }

  window.addEventListener('message', (ev) => {
    if (ev.source === window && ev.data?.__kearsPickMetricsSync === 1 && cache.size) {
      try {
        window.postMessage({ __kearsPickMetrics: 1, items: Array.from(cache.values()) }, location.origin);
      } catch {}
    }
  });

  const origFetch = window.fetch;
  if (typeof origFetch === 'function') {
    window.fetch = function kearsPickFetch(input, init) {
      const url = typeof input === 'string' ? input : (input?.url || '');
      const promise = origFetch.apply(this, arguments);
      if (API_RE.test(url)) {
        promise.then((res) => {
          if (res && res.ok && typeof res.clone === 'function') {
            res.clone().text().then(inspectText).catch(() => {});
          }
        }).catch(() => {});
      }
      return promise;
    };
  }

  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function kearsPickOpen(method, url) {
    this.__kearsPickUrl = typeof url === 'string' ? url : String(url || '');
    return origOpen.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function kearsPickSend() {
    if (this.__kearsPickUrl && API_RE.test(this.__kearsPickUrl)) {
      this.addEventListener('load', function onLoad() {
        try {
          if (this.responseType === '' || this.responseType === 'text') inspectText(this.responseText);
        } catch {}
      }, { once: true });
    }
    return origSend.apply(this, arguments);
  };
})();
