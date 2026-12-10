-- 表结构（SQL Server）。执行方式：
--   sqlcmd -S localhost -d shop -U shop -P Shop@123456 -i schema.sql
-- 脚本可重复执行：表已存在就跳过

IF OBJECT_ID(N'dbo.categories', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.categories (
        id         INT IDENTITY (1,1) NOT NULL,
        name       NVARCHAR(64)  NOT NULL,
        sort       INT           NOT NULL CONSTRAINT df_categories_sort DEFAULT 0,
        created_at DATETIME2(0)  NOT NULL CONSTRAINT df_categories_created DEFAULT SYSDATETIME(),
        CONSTRAINT pk_categories PRIMARY KEY (id),
        CONSTRAINT uk_categories_name UNIQUE (name)
    );
END
GO

IF OBJECT_ID(N'dbo.products', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.products (
        id          INT IDENTITY (1,1) NOT NULL,
        category_id INT            NOT NULL,
        name        NVARCHAR(128)  NOT NULL,
        subtitle    NVARCHAR(255)  NULL,
        price       DECIMAL(10, 2) NOT NULL,
        stock       INT            NOT NULL CONSTRAINT df_products_stock DEFAULT 0,
        sales       INT            NOT NULL CONSTRAINT df_products_sales DEFAULT 0,
        emoji       NVARCHAR(16)   NULL,
        hue         INT            NOT NULL CONSTRAINT df_products_hue DEFAULT 210,
        image       NVARCHAR(255)  NULL,
        description NVARCHAR(MAX)  NULL,
        status      TINYINT        NOT NULL CONSTRAINT df_products_status DEFAULT 1,
        deleted     BIT            NOT NULL CONSTRAINT df_products_deleted DEFAULT 0,
        created_at  DATETIME2(0)   NOT NULL CONSTRAINT df_products_created DEFAULT SYSDATETIME(),
        updated_at  DATETIME2(0)   NOT NULL CONSTRAINT df_products_updated DEFAULT SYSDATETIME(),
        CONSTRAINT pk_products PRIMARY KEY (id),
        CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES dbo.categories (id)
    );

    CREATE INDEX idx_products_category ON dbo.products (category_id, status, deleted);
    CREATE INDEX idx_products_sales ON dbo.products (status, sales DESC);
END
GO

IF OBJECT_ID(N'dbo.users', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.users (
        id            INT IDENTITY (1,1) NOT NULL,
        username      NVARCHAR(32)  NOT NULL,
        password_hash NVARCHAR(100) NOT NULL,
        email         NVARCHAR(128) NOT NULL,
        nickname      NVARCHAR(32)  NULL,
        phone         NVARCHAR(20)  NULL,
        role          TINYINT       NOT NULL CONSTRAINT df_users_role DEFAULT 0,
        status        TINYINT       NOT NULL CONSTRAINT df_users_status DEFAULT 1,
        created_at    DATETIME2(0)  NOT NULL CONSTRAINT df_users_created DEFAULT SYSDATETIME(),
        CONSTRAINT pk_users PRIMARY KEY (id),
        CONSTRAINT uk_users_username UNIQUE (username),
        CONSTRAINT uk_users_email UNIQUE (email)
    );
END
GO

IF OBJECT_ID(N'dbo.cart_items', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.cart_items (
        id         INT IDENTITY (1,1) NOT NULL,
        user_id    INT           NOT NULL,
        product_id INT           NOT NULL,
        quantity   INT           NOT NULL,
        created_at DATETIME2(0)  NOT NULL CONSTRAINT df_cart_created DEFAULT SYSDATETIME(),
        updated_at DATETIME2(0)  NOT NULL CONSTRAINT df_cart_updated DEFAULT SYSDATETIME(),
        CONSTRAINT pk_cart_items PRIMARY KEY (id),
        CONSTRAINT uk_cart_user_product UNIQUE (user_id, product_id),
        CONSTRAINT fk_cart_user FOREIGN KEY (user_id) REFERENCES dbo.users (id),
        CONSTRAINT fk_cart_product FOREIGN KEY (product_id) REFERENCES dbo.products (id)
    );
END
GO

IF OBJECT_ID(N'dbo.orders', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.orders (
        id               INT IDENTITY (1,1) NOT NULL,
        order_no         VARCHAR(20)    NOT NULL,
        user_id          INT            NOT NULL,
        total_amount     DECIMAL(10, 2) NOT NULL,
        status           TINYINT        NOT NULL CONSTRAINT df_orders_status DEFAULT 10,
        receiver_name    NVARCHAR(32)   NOT NULL,
        receiver_phone   NVARCHAR(20)   NOT NULL,
        receiver_address NVARCHAR(255)  NOT NULL,
        remark           NVARCHAR(255)  NULL,
        pay_time         DATETIME2(0)   NULL,
        ship_time        DATETIME2(0)   NULL,
        finish_time      DATETIME2(0)   NULL,
        cancel_time      DATETIME2(0)   NULL,
        created_at       DATETIME2(0)   NOT NULL CONSTRAINT df_orders_created DEFAULT SYSDATETIME(),
        CONSTRAINT pk_orders PRIMARY KEY (id),
        CONSTRAINT uk_orders_no UNIQUE (order_no),
        CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES dbo.users (id)
    );

    CREATE INDEX idx_orders_user ON dbo.orders (user_id, created_at DESC);
    CREATE INDEX idx_orders_status ON dbo.orders (status, created_at DESC);
    CREATE INDEX idx_orders_pay_time ON dbo.orders (pay_time);
END
GO

IF OBJECT_ID(N'dbo.order_items', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.order_items (
        id           INT IDENTITY (1,1) NOT NULL,
        order_id     INT            NOT NULL,
        product_id   INT            NOT NULL,
        product_name NVARCHAR(128)  NOT NULL,
        emoji        NVARCHAR(16)   NULL,
        price        DECIMAL(10, 2) NOT NULL,
        quantity     INT            NOT NULL,
        subtotal     DECIMAL(10, 2) NOT NULL,
        CONSTRAINT pk_order_items PRIMARY KEY (id),
        CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES dbo.orders (id)
    );

    CREATE INDEX idx_order_items_order ON dbo.order_items (order_id);
    CREATE INDEX idx_order_items_product ON dbo.order_items (product_id);
END
GO
