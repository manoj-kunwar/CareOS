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
});
