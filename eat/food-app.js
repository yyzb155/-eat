// 主应用逻辑
const foodName = document.getElementById('foodName');
const foodImage = document.getElementById('foodImage');
const addTextBtn = document.getElementById('addTextBtn');
const addImageBtn = document.getElementById('addImageBtn');
const randomBtn = document.getElementById('randomBtn');
const searchBtn = document.getElementById('searchBtn');
const foodGrid = document.getElementById('foodGrid');
const foodCount = document.getElementById('foodCount');
const wheelArea = document.getElementById('wheelArea');
const wheelCanvas = document.getElementById('wheelCanvas');
const spinBtn = document.getElementById('spinBtn');
const resultArea = document.getElementById('resultArea');
const resultContent = document.getElementById('resultContent');
const searchResults = document.getElementById('searchResults');

let spinning = false;
let currentRotation = 0;

// 初始化
renderFoods();

// 添加文字美食
addTextBtn.onclick = () => {
    const name = foodName.value.trim();
    if (!name) return alert('请输入美食名称');
    FoodStorage.add({ type: 'text', name });
    foodName.value = '';
    renderFoods();
};

// 添加图片美食
addImageBtn.onclick = () => foodImage.click();
foodImage.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.match('image/png')) return alert('请上传PNG格式图片');
    
    const reader = new FileReader();
    reader.onload = (e) => {
        const name = foodName.value.trim() || file.name.replace('.png', '');
        FoodStorage.add({ type: 'image', name, data: e.target.result });
        foodName.value = '';
        foodImage.value = '';
        renderFoods();
    };
    reader.readAsDataURL(file);
};

// 渲染美食列表
function renderFoods() {
    const foods = FoodStorage.getAll();
    foodCount.textContent = foods.length;
    foodGrid.innerHTML = foods.map(food => `
        <div class="food-item">
            <button class="delete-btn" onclick="deleteFood(${food.id})">×</button>
            ${food.type === 'image' ? `<img src="${food.data}" alt="${food.name}">` : ''}
            <div class="name">${food.name}</div>
        </div>
    `).join('');
}

// 删除美食
function deleteFood(id) {
    FoodStorage.remove(id);
    renderFoods();
}

// 绘制转盘
function drawWheel(foods, rotation = 0) {
    const ctx = wheelCanvas.getContext('2d');
    const centerX = 200, centerY = 200, radius = 180;
    const colors = ['#ff9a56', '#ffd26f', '#ff6a88', '#ffb347', '#ffa07a'];
    const anglePerSlice = (2 * Math.PI) / foods.length;
    const offset = -Math.PI / 2 - anglePerSlice / 2;
    
    ctx.clearRect(0, 0, 400, 400);
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(rotation);
    
    foods.forEach((food, i) => {
        const startAngle = offset + i * anglePerSlice;
        const endAngle = startAngle + anglePerSlice;
        
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, radius, startAngle, endAngle);
        ctx.fillStyle = colors[i % colors.length];
        ctx.fill();
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 3;
        ctx.stroke();
        
        ctx.save();
        ctx.rotate(startAngle + anglePerSlice / 2);
        ctx.textAlign = 'center';
        ctx.fillStyle = 'white';
        ctx.font = 'bold 16px Arial';
        ctx.fillText(food.name.substring(0, 6), radius * 0.6, 5);
        ctx.restore();
    });
    
    ctx.restore();
}

// 随机选择
randomBtn.onclick = () => {
    const foods = FoodStorage.getAll();
    if (foods.length === 0) return alert('请先添加美食');
    
    const winnerIndex = Math.floor(Math.random() * foods.length);
    const winner = foods[winnerIndex];
    
    resultContent.innerHTML = winner.type === 'image' 
        ? `<img src="${winner.data}" alt="${winner.name}"><br>${winner.name}`
        : winner.name;
    resultArea.style.display = 'block';
    resultArea.scrollIntoView({ behavior: 'smooth' });
};

// 转盘旋转
let animationId = null;
spinBtn.onclick = () => {
    const foods = FoodStorage.getAll();
    if (foods.length === 0) return;
    
    if (!spinning) {
        spinning = true;
        spinBtn.textContent = '停止';
        const anglePerSlice = (2 * Math.PI) / foods.length;
        
        function animate() {
            currentRotation += 0.2;
            drawWheel(foods, currentRotation);
            animationId = requestAnimationFrame(animate);
        }
        animate();
    } else {
        spinning = false;
        spinBtn.textContent = '开始抽奖';
        cancelAnimationFrame(animationId);
        
        const anglePerSlice = (2 * Math.PI) / foods.length;
        const normalizedRotation = ((currentRotation % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        const pointerAngle = (Math.PI / 2 + anglePerSlice / 2 - normalizedRotation + 2 * Math.PI) % (2 * Math.PI);
        const winnerIndex = Math.floor(pointerAngle / anglePerSlice) % foods.length;
        
        setTimeout(() => {
            const winner = foods[winnerIndex];
            resultContent.innerHTML = winner.type === 'image' 
                ? `<img src="${winner.data}" alt="${winner.name}"><br>${winner.name}`
                : winner.name;
            wheelArea.style.display = 'none';
            resultArea.style.display = 'block';
            resultArea.scrollIntoView({ behavior: 'smooth' });
        }, 1000);
    }
};

// 搜索附近美食
searchBtn.onclick = async () => {
    searchBtn.textContent = '搜索中...';
    searchBtn.disabled = true;
    try {
        const results = await AmapAPI.searchNearby();
        displayResults(results);
        document.getElementById('keywordArea').style.display = 'block';
    } catch (error) {
        alert(error.message);
    } finally {
        searchBtn.textContent = '定位并搜索';
        searchBtn.disabled = false;
    }
};

// 关键词搜索
const keywordInput = document.getElementById('keywordInput');
const keywordSearchBtn = document.getElementById('keywordSearchBtn');
const tagBtns = document.querySelectorAll('.tag-btn');

tagBtns.forEach(btn => {
    btn.onclick = () => {
        keywordInput.value = btn.dataset.keyword;
        keywordSearchBtn.click();
    };
});

keywordSearchBtn.onclick = async () => {
    const keyword = keywordInput.value.trim() || '餐饮';
    keywordSearchBtn.textContent = '搜索中...';
    keywordSearchBtn.disabled = true;
    try {
        const results = await AmapAPI.searchNearby(keyword);
        displayResults(results);
    } catch (error) {
        alert(error.message);
    } finally {
        keywordSearchBtn.textContent = '关键词搜索';
        keywordSearchBtn.disabled = false;
    }
};

// 显示搜索结果
function displayResults(results) {
    searchResults.innerHTML = results.map(item => `
        <div class="search-item">
            <div class="info">
                <div class="name">${item.name} ${item.rating !== '暂无评分' ? `<span class="rating">⭐${item.rating}分</span>` : ''}</div>
                <div class="address">${item.address} (${item.distance}米)</div>
            </div>
            <button onclick="addFromSearch('${item.name.replace(/'/g, "\\'")}')">添加</button>
        </div>
    `).join('');
}

// 从搜索结果添加
function addFromSearch(name) {
    FoodStorage.add({ type: 'text', name });
    renderFoods();
    alert('已添加到美食库');
}
