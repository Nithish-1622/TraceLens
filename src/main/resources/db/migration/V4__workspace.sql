create table workspace (
    singleton boolean primary key check (singleton),
    project varchar(64) not null,
    environment varchar(64) not null
);
