// Plain objects, so the example needs no install: nothing is imported from @heybejs/core
export default {
  up: (app: any) =>
    app.collections.import(
      [
        {
          name: "messages",
          type: "base",
          listRule: "",
          viewRule: "",
          createRule: "",
          fields: [
            { type: "text", name: "text", required: true, max: 200 },
            { type: "autodate", name: "created", onCreate: true },
          ],
        },
      ],
      false,
    ),
  down: (app: any) =>
    app.collections.delete(app.collections.require("messages")),
};
