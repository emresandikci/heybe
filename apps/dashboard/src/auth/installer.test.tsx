import { expect, spyOn, test } from "bun:test";
import { screen, waitFor } from "@testing-library/react";
import { fakeServer } from "../test/fake-server";
import { SUPERUSER, fakeToken, renderApp } from "../test/render";

const installerToken = fakeToken({ id: "installer" });

const health = (data: object) => () => ({ code: 200, message: "", data });
const needsSetupServer = () =>
  fakeServer().on("GET", "/api/health", health({ needsSetup: true }));

test("installer creates the first superuser with the installer token and signs in", async () => {
  const server = needsSetupServer()
    .on("POST", "/api/collections/_superusers/records", SUPERUSER)
    .on("POST", "/api/collections/_superusers/auth-with-password", {
      token: fakeToken(),
      record: SUPERUSER,
    });
  const { router, client, user } = renderApp({
    path: `/hbinstall/${installerToken}`,
    server,
    auth: "none",
  });
  await user.type(await screen.findByLabelText("Email"), "admin@example.com");
  await user.type(screen.getByLabelText("Password"), "secret12345");
  await user.type(screen.getByLabelText("Confirm password"), "secret12345");
  await user.click(screen.getByRole("button", { name: "Create superuser" }));

  await screen.findByRole("button", { name: "admin@example.com" });
  const [create] = server.find("POST", "/api/collections/_superusers/records");
  expect(create!.headers.get("authorization")).toBe(installerToken);
  expect(create!.body).toEqual({
    email: "admin@example.com",
    password: "secret12345",
    passwordConfirm: "secret12345",
  });
  const [login] = server.find(
    "POST",
    "/api/collections/_superusers/auth-with-password",
  );
  expect(login!.headers.get("authorization")).toBeNull();
  await waitFor(() =>
    expect(router.state.location.pathname).toBe("/collections/hbc_posts"),
  );
  expect(client.authStore.token).toBe(fakeToken());
});

test("installer shows create validation errors next to the inputs", async () => {
  const server = needsSetupServer().on(
    "POST",
    "/api/collections/_superusers/records",
    {
      code: 400,
      message: "Failed to create record.",
      data: { password: { code: "x", message: "Too short." } },
    },
    400,
  );
  const { user } = renderApp({
    path: `/hbinstall/${installerToken}`,
    server,
    auth: "none",
  });
  await user.type(await screen.findByLabelText("Email"), "admin@example.com");
  await user.type(screen.getByLabelText("Password"), "x");
  await user.type(screen.getByLabelText("Confirm password"), "x");
  await user.click(screen.getByRole("button", { name: "Create superuser" }));

  expect(await screen.findByText("Too short.")).toBeTruthy();
  expect(screen.getByLabelText("Password").getAttribute("aria-invalid")).toBe(
    "true",
  );
});

test("an expired installer token shows the expiry message and no form", async () => {
  renderApp({
    path: `/hbinstall/${fakeToken({ exp: 1 })}`,
    server: needsSetupServer(),
    auth: "none",
  });
  expect(
    await screen.findByText(
      "This installer link has expired. Restart the server to print a new one.",
    ),
  ).toBeTruthy();
  expect(screen.queryByLabelText("Email")).toBeNull();
  expect(screen.queryByLabelText("Backup file")).toBeNull();
});

test("expired installer link shows its own title and a sign in link", async () => {
  renderApp({
    path: `/hbinstall/${fakeToken({ exp: 1 })}`,
    server: needsSetupServer(),
    auth: "none",
  });
  expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe(
    "Installer link expired",
  );
  expect(
    screen.getByRole("link", { name: "Sign in" }).getAttribute("href"),
  ).toContain("/login");
});

test("installer restore uploads then restores with the installer token", async () => {
  let restored = false;
  const server = fakeServer()
    .on("GET", "/api/health", () => ({
      code: 200,
      message: "",
      data: restored ? {} : { needsSetup: true },
    }))
    .on("POST", "/api/backups/upload", () => undefined)
    .on("POST", "/api/backups/:key/restore", () => {
      restored = true;
    });
  const { router, user } = renderApp({
    path: `/hbinstall/${installerToken}`,
    server,
    auth: "none",
  });
  const file = new File(["zip"], "hb backup.zip", {
    type: "application/zip",
  });
  await user.upload(await screen.findByLabelText("Backup file"), file);
  await user.click(screen.getByRole("button", { name: "Upload and restore" }));

  expect(
    await screen.findByText(
      "Restore started. The server restarts with the restored data; reload this page in a few seconds.",
    ),
  ).toBeTruthy();
  expect(screen.getByRole("button", { name: "Reload" })).toBeTruthy();
  const [upload] = server.find("POST", "/api/backups/upload");
  expect(upload!.headers.get("authorization")).toBe(installerToken);
  expect((upload!.form!.get("file") as File).name).toBe("hb backup.zip");
  const restores = server.requests.filter((r) => r.path.endsWith("/restore"));
  expect(restores.map((r) => r.path)).toEqual([
    "/api/backups/hb%20backup.zip/restore",
  ]);
  expect(restores[0]!.headers.get("authorization")).toBe(installerToken);
  expect(server.requests.indexOf(upload!)).toBeLessThan(
    server.requests.indexOf(restores[0]!),
  );

  const reload = spyOn(location, "reload").mockImplementation(() => {});
  await user.click(screen.getByRole("button", { name: "Reload" }));
  expect(router.state.location.pathname).toBe("/login");
  expect(reload).toHaveBeenCalledTimes(1);
  reload.mockRestore();
});

test("the dashboard goes to the setup page while no superuser exists", async () => {
  const { router } = renderApp({
    path: "/",
    server: needsSetupServer(),
    auth: "none",
  });
  expect(await screen.findByLabelText("Setup link or token")).toBeTruthy();
  expect(router.state.location.pathname).toBe("/hbinstall");
  expect(screen.getByText("heybe superuser upsert EMAIL PASS")).toBeTruthy();
});

test("the login page goes to the setup page while no superuser exists", async () => {
  const { router } = renderApp({
    path: "/login",
    server: needsSetupServer(),
    auth: "none",
  });
  await screen.findByLabelText("Setup link or token");
  expect(router.state.location.pathname).toBe("/hbinstall");
});

test("both installer routes go to login once a superuser exists", async () => {
  const first = renderApp({ path: "/hbinstall", auth: "none" });
  await waitFor(() =>
    expect(first.router.state.location.pathname).toBe("/login"),
  );
  first.result.unmount();
  const second = renderApp({
    path: `/hbinstall/${installerToken}`,
    auth: "none",
  });
  await waitFor(() =>
    expect(second.router.state.location.pathname).toBe("/login"),
  );
});

test.each([
  [
    "a pasted setup link",
    `http://127.0.0.1:8090/_/#/hbinstall/${installerToken}`,
  ],
  ["a raw token", ` ${installerToken} `],
])("%s opens the installer with its token", async (_, pasted) => {
  const { router, user } = renderApp({
    path: "/hbinstall",
    server: needsSetupServer(),
    auth: "none",
  });
  await user.type(await screen.findByLabelText("Setup link or token"), pasted);
  await user.click(screen.getByRole("button", { name: "Continue" }));
  await screen.findByRole("button", { name: "Create superuser" });
  expect(router.state.location.pathname).toBe(`/hbinstall/${installerToken}`);
});
