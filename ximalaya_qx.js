// 喜马拉雅去广告 QX 版响应处理脚本
// 由 Loon 插件「喜马拉雅去广告」(可莉, hub.kelee.one) 的 response.json.jq/delete/mock 规则转换
// 仅供个人在 Quantumult X 中使用

const url = $request.url;
let body = $response.body;

function delPath(obj, path) {
  const parts = path.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (cur == null || typeof cur !== 'object') return;
    cur = cur[parts[i]];
  }
  if (cur && typeof cur === 'object') delete cur[parts[parts.length - 1]];
}

try {
  // 订阅 - 圈子推荐: 返回空卡片 (原 mock 规则)
  if (/\/community\/square\/v\d\/stream\?/.test(url)) {
    $done({ body: JSON.stringify({ data: { cards: [{ content: {}, type: 'RECOMMENDS' }] }, ret: 0 }) });
  } else {
    const obj = JSON.parse(body);

    if (/\/discovery-feed\/v\d\/mix\//.test(url)) {
      // 首页推荐卡片: 去掉 SceneListenCard
      if (Array.isArray(obj.heData)) {
        obj.heData = obj.heData.filter(function (item) {
          const list = item && item.item && item.item.list;
          if (!Array.isArray(list)) return true;
          return !list.some(function (x) { return x && x.bizType === 'SceneListenCard'; });
        });
      }
    } else if (/\/discovery-category\/customCategories\//.test(url)) {
      // 首页精简频道分类: 去掉 直播/123狂欢节/SVIP
      const bad = /直播|123狂欢节|SVIP/i;
      if (Array.isArray(obj.categoryList)) {
        obj.categoryList.forEach(function (cat) {
          if (cat && Array.isArray(cat.itemList)) {
            cat.itemList = cat.itemList.filter(function (x) { return !(x && bad.test(x.title || '')); });
          }
        });
      }
      if (Array.isArray(obj.customCategoryList)) {
        obj.customCategoryList = obj.customCategoryList.filter(function (x) { return !(x && bad.test(x.title || '')); });
      }
    } else if (/\/football-portal\/diff2\/batch\?/.test(url)) {
      // 全局广告: 递归删除任意层级的广告/开屏配置 (含嵌套 JSON 字符串)
      const badKey = /^(ad|ads|toc|splash|splashAd|startupAd|launchAd|openScreenAd|bootAd)$/i;
      const purge = function (o) {
        if (Array.isArray(o)) { o.forEach(purge); return o; }
        if (o && typeof o === 'object') {
          Object.keys(o).forEach(function (k) {
            if (badKey.test(k)) { delete o[k]; return; }
            const v = o[k];
            if (typeof v === 'string' && /^\s*[\[{]/.test(v)) {
              try { o[k] = JSON.stringify(purge(JSON.parse(v))); } catch (e) {}
            } else { purge(v); }
          });
        }
        return o;
      };
      purge(obj);
    } else if (/\/nexus-web\/v\d\/tabs\/customTabs\?/.test(url)) {
      // 订阅精简类别: 去掉 大赛
      if (obj.data && Array.isArray(obj.data.feedTabs)) {
        obj.data.feedTabs = obj.data.feedTabs.filter(function (x) { return !(x && x.name === '大赛'); });
      }
    } else if (/\/mobile-playpage\/playpage\/tabs\/v2\//.test(url)) {
      // 播放器提示语
      delPath(obj, 'data.playpage.resourceMap.defaultResource');
      delPath(obj, 'data.playpage.resourceMap.playPageTip');
    } else if (/\/mobile-user\/v\d\/homePage\//.test(url)) {
      // 我的页面: 去掉免费听图标, 服务模块只留 全部服务
      delPath(obj, 'data.freeListenV2');
      if (obj.data && obj.data.serviceModule && Array.isArray(obj.data.serviceModule.entrances)) {
        obj.data.serviceModule.entrances = obj.data.serviceModule.entrances.filter(function (x) {
          return x && x.name === '全部服务';
        });
      }
    }

    $done({ body: JSON.stringify(obj) });
  }
} catch (e) {
  $done({});
}
