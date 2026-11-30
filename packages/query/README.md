# @heybejs/query

The typed query syntax of [Heybe](https://github.com/emresandikci/heybe). The same `where`, `orderBy` and `expand` objects work on the server and in the browser, and are checked against the types `heybe typegen` writes for your collections.

```sh
npm install @heybejs/client @heybejs/query
```

```ts
const posts = await heybe.records("posts").findMany({
  where: { status: "published", views: { gt: 50 } },
  orderBy: { created: "desc" },
  expand: { author: true },
});
```

It is a peer dependency of `@heybejs/client`. See [Queries](https://emresandikci.github.io/heybe/queries) for every operator.

## Documentation

https://emresandikci.github.io/heybe/queries

## License

[MIT](LICENSE)
