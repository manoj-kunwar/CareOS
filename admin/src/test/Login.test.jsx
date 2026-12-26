import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import axios from "axios";
import Login from "../pages/Login";
import { AdminContext } from "../context/AdminContext";
import { DoctorContext } from "../context/DoctorContext";
import { toast } from "react-toastify";

vi.mock("axios", () => ({ default: { post: vi.fn(), get: vi.fn() } }));
vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const renderLogin = ({ setAToken = vi.fn(), setDToken = vi.fn() } = {}) =>
  render(
    <AdminContext.Provider value={{ setAToken, backendUrl: "http://api.test" }}>
      <DoctorContext.Provider value={{ setDToken }}>
        <Login />
      </DoctorContext.Provider>
    </AdminContext.Provider>
  );

describe("Admin/Doctor login", () => {
  beforeEach(() => vi.clearAllMocks());

  test("signs an admin in against the admin endpoint", async () => {
    const user = userEvent.setup();
    const setAToken = vi.fn();
    const setDToken = vi.fn();
    axios.post.mockResolvedValue({ data: { success: true, token: "admin-jwt" } });
    renderLogin({ setAToken, setDToken });

    await user.type(screen.getByLabelText("Email"), "admin@careos.example");
    await user.type(screen.getByLabelText("Password"), "secret-pass");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => expect(setAToken).toHaveBeenCalledWith("admin-jwt"));
    expect(setDToken).not.toHaveBeenCalled();
    expect(axios.post).toHaveBeenCalledWith("http://api.test/api/admin/login", {
      email: "admin@careos.example",
      password: "secret-pass",
    });
  });

  test("switching to the Doctor tab uses the doctor endpoint and sets dToken", async () => {
    const user = userEvent.setup();
    const setAToken = vi.fn();
    const setDToken = vi.fn();
    axios.post.mockResolvedValue({ data: { success: true, token: "doctor-jwt" } });
    renderLogin({ setAToken, setDToken });

    await user.click(screen.getByRole("tab", { name: "Doctor" }));
    await user.type(screen.getByLabelText("Email"), "doctor@careos.example");
    await user.type(screen.getByLabelText("Password"), "secret-pass");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => expect(setDToken).toHaveBeenCalledWith("doctor-jwt"));
    expect(setAToken).not.toHaveBeenCalled();
    expect(axios.post).toHaveBeenCalledWith("http://api.test/api/doctor/login", {
      email: "doctor@careos.example",
      password: "secret-pass",
    });
  });

  test("surfaces the API error when sign in is rejected", async () => {
    const user = userEvent.setup();
    axios.post.mockRejectedValue({ response: { data: { message: "Invalid credentials" } } });
    renderLogin();

    await user.type(screen.getByLabelText("Email"), "admin@careos.example");
    await user.type(screen.getByLabelText("Password"), "wrong-pass");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Invalid credentials"));
  });

  test("offers first-admin registration when the database has no admin yet", async () => {
    const user = userEvent.setup();
    const setAToken = vi.fn();
    axios.get.mockResolvedValue({ data: { success: true, registrationOpen: true } });
    axios.post.mockResolvedValue({ data: { success: true, token: "first-admin-jwt" } });
    renderLogin({ setAToken });

    const createFirst = await screen.findByRole("button", { name: "Create the first admin account" });
    expect(axios.get).toHaveBeenCalledWith("http://api.test/api/admin/registration-status");
    await user.click(createFirst);

    expect(screen.queryByRole("button", { name: "Sign in" })).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("Full name"), "  Asha Rai  ");
    await user.type(screen.getByLabelText("Email"), "ASHA@careos.example");
    await user.type(screen.getByLabelText("Password"), "FirstAdminPass123");
    await user.click(screen.getByRole("button", { name: "Create admin account" }));

    await waitFor(() => expect(setAToken).toHaveBeenCalledWith("first-admin-jwt"));
    expect(axios.post).toHaveBeenCalledWith("http://api.test/api/admin/register", {
      name: "Asha Rai",
      email: "ASHA@careos.example",
      password: "FirstAdminPass123",
    });
    expect(toast.success).toHaveBeenCalledWith("Administrator account created");
  });

  test("hides registration once an admin exists and supports going back to sign in", async () => {
    const user = userEvent.setup();
    const setAToken = vi.fn();
    axios.get.mockResolvedValue({ data: { success: true, registrationOpen: true } });
    renderLogin({ setAToken });

    await user.click(await screen.findByRole("button", { name: "Create the first admin account" }));
    expect(screen.getByLabelText("Full name")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Back to sign in" }));
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Full name")).not.toBeInTheDocument();

    // The Doctor tab never offers admin registration.
    await user.click(screen.getByRole("tab", { name: "Doctor" }));
    expect(screen.queryByRole("button", { name: "Create the first admin account" })).not.toBeInTheDocument();
  });

  test("does not offer registration when the backend reports it is closed", async () => {
    axios.get.mockResolvedValue({ data: { success: true, registrationOpen: false } });
    renderLogin();

    await waitFor(() => expect(axios.get).toHaveBeenCalled());
    expect(screen.queryByRole("button", { name: /create the first admin account/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
  });

  test("validates the first-admin registration form before calling the API", async () => {
    const user = userEvent.setup();
    axios.get.mockResolvedValue({ data: { success: true, registrationOpen: true } });
    renderLogin();

    await user.click(await screen.findByRole("button", { name: "Create the first admin account" }));
    await user.type(screen.getByLabelText("Full name"), "Asha Rai");
    await user.type(screen.getByLabelText("Email"), "asha@careos.example");
    await user.type(screen.getByLabelText("Password"), "short");
    await user.click(screen.getByRole("button", { name: "Create admin account" }));

    expect(toast.error).toHaveBeenCalledWith("Password must be at least 8 characters.");
    expect(axios.post).not.toHaveBeenCalled();
  });
});
