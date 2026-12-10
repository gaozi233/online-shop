-- 演示数据：4 个分类 + 6 件商品
-- 执行：sqlcmd -S localhost -d shop -U shop -P Shop@123456 -i seed.sql
-- 重复执行不会插重复（按名称判断）

IF NOT EXISTS (SELECT 1 FROM dbo.categories)
BEGIN
    INSERT INTO dbo.categories (name, sort)
    VALUES (N'外设', 1), (N'数码', 2), (N'家居', 3), (N'图书', 4);
END
GO

IF NOT EXISTS (SELECT 1 FROM dbo.products)
BEGIN
    INSERT INTO dbo.products (category_id, name, subtitle, price, stock, sales, emoji, hue)
    SELECT c.id, v.name, v.subtitle, v.price, v.stock, v.sales, v.emoji, v.hue
    FROM (VALUES
        (N'外设', N'机械键盘 87 键 静音红轴', N'全键无冲 · 三模连接 · PBT 键帽', 299.00, 42, 128, N'⌨️', 218),
        (N'外设', N'无线鼠标 轻量化 68g', N'2.4G / 蓝牙双模 · 26000DPI', 129.00, 88, 342, N'🖱️', 202),
        (N'数码', N'主动降噪耳机 蓝牙 5.3', N'42dB 深度降噪 · 单次 8 小时', 899.00, 18, 260, N'🎧', 274),
        (N'数码', N'移动电源 20000mAh', N'65W 双向快充 · 可带上飞机', 199.00, 64, 610, N'🔋', 142),
        (N'家居', N'陶瓷马克杯 350ml', N'釉下彩工艺 · 可微波可洗碗机', 39.00, 120, 540, N'☕', 26),
        (N'图书', N'深入理解计算机系统', N'CSAPP 第 3 版 · 精装', 139.00, 14, 180, N'📘', 222)
    ) AS v(category_name, name, subtitle, price, stock, sales, emoji, hue)
    JOIN dbo.categories c ON c.name = v.category_name;
END
GO
