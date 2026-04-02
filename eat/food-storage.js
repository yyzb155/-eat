// 数据存储模块
const FoodStorage = {
    KEY: 'foodList',

    getAll() {
        const data = localStorage.getItem(this.KEY);
        return data ? JSON.parse(data) : [];
    },

    save(foods) {
        localStorage.setItem(this.KEY, JSON.stringify(foods));
    },

    add(food) {
        const foods = this.getAll();
        foods.push({ id: Date.now(), ...food });
        this.save(foods);
        return foods;
    },

    remove(id) {
        const foods = this.getAll().filter(f => f.id !== id);
        this.save(foods);
        return foods;
    }
};
