-- 初始化脚本：建库 + 建专用登录
-- 用 Windows 管理员身份执行（sqlcmd -S localhost -E -i init.sql）
-- 前提：已启用「SQL Server 和 Windows 身份验证模式」并重启过服务

IF DB_ID(N'shop') IS NULL
BEGIN
    CREATE DATABASE shop;
END
GO

USE shop;
GO

-- 专用登录：应用和 Navicat 都用它，不给 sa
IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = N'shop')
BEGIN
    CREATE LOGIN shop
        WITH PASSWORD = N'Shop@123456',
             CHECK_POLICY = OFF,
             DEFAULT_DATABASE = shop;
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.database_principals WHERE name = N'shop')
BEGIN
    CREATE USER shop FOR LOGIN shop;
    ALTER ROLE db_owner ADD MEMBER shop;
END
GO

SELECT DB_NAME() AS current_db, SUSER_SNAME() AS login_name;
GO
