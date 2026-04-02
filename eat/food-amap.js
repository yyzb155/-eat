// 高德地图API模块（Web服务API）
const AmapAPI = {
    KEY: '169ec95e2d00c510762c97ffb1be7417',
    currentPosition: null,

    searchNearby(keyword = '餐饮') {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('浏览器不支持定位'));
                return;
            }
            
            const doSearch = (longitude, latitude) => {
                this.currentPosition = { longitude, latitude };
                const callback = 'amapCallback' + Date.now();
                
                window[callback] = (data) => {
                    delete window[callback];
                    if (data.status === '1' && data.pois && data.pois.length > 0) {
                        resolve(data.pois.map(poi => ({
                            name: poi.name,
                            address: poi.address || '暂无地址',
                            distance: Math.round(poi.distance) || '未知',
                            rating: poi.biz_ext?.rating || '暂无评分',
                            type: poi.type || '餐饮'
                        })));
                    } else {
                        reject(new Error('未找到相关美食'));
                    }
                };
                
                const script = document.createElement('script');
                script.src = `https://restapi.amap.com/v3/place/around?key=${this.KEY}&location=${longitude},${latitude}&keywords=${keyword}&types=050000|060000&radius=2000&offset=20&callback=${callback}`;
                script.onerror = () => reject(new Error('网络请求失败'));
                document.body.appendChild(script);
                setTimeout(() => document.body.removeChild(script), 5000);
            };

            if (this.currentPosition) {
                doSearch(this.currentPosition.longitude, this.currentPosition.latitude);
            } else {
                navigator.geolocation.getCurrentPosition(
                    (position) => doSearch(position.coords.longitude, position.coords.latitude),
                    () => reject(new Error('定位失败，请允许浏览器获取位置'))
                );
            }
        });
    }
};
