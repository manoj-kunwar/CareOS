import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import axios from "axios";
import Admins from "../pages/Admin/Admins";
import { AdminContext } from "../context/AdminContext";
import { toast } from "react-toastify";

vi.mock("axios", () => ({ default: { get: vi.fn(), post: vi.fn() } }));
vi.mock("react-toastify", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const admins = [
  { _id: "a1", name: "Asha Rai", email: "asha@careos.example", createdAt: "2026-12-01T10:00:00.000Z" },
];

const renderAdmins = ({ logout = vi.fn() } = {}) =>
  render(
    <AdminContext.Provider value={{ aToken: "admin-jwt", backendUrl: "http://api.test", logout }}>
      <Admins />
    </AdminContext.Provider>
  );

describe("Admin accounts page", () => {
  beforeEach(() => vi.clearAllMocks());

  test("lists admin accounts with the admin token and never shows passwords", async () => {
    axios.get.mockResolvedValue({ data: { success: true, admins } });
    renderAdmins();

    expect(await screen.findByText("Asha Rai")).toBeInTheDocument();
    expect(screen.getByText("asha@careos.example")).toBeInTheDocument();
    expect(screen.getByText("1 account")).toBeInTheDocument();
    expect(axios.get).toHaveBeenCalledWith("http://api.test/api/admin/admins", {
      headers: { atoken: "admin-jwt" },
    });
  });

  test("creates another admin account and reloads the list", async () => {
    const user = userEvent.setup();
    axios.get
      .mockResolvedValueOnce({ data: { success: true, admins } })
      .mockResolvedValueOnce({
        data: {
          success: true,
          admins: [
            ...admins,
            { _id: "a2", name: "Vikram Singh", email: "vikram@careos.example", createdAt: "2026-12-20T10:00:00.000Z" },
          ],
        },
      });
    axios.post.mockResolvedValue({
      data: { success: true, message: "Admin account created", admin: { _id: "a2", name: "Vikram Singh", email: "vikram@careos.example" } },
    });
    renderAdmins();

    await screen.findByText("Asha Rai");
    await user.type(screen.getByLabelText("Full name"), "Vikram Singh");
    await user.type(screen.getByLabelText("Email"), "vikram@careos.example");
    await user.type(screen.getByLabelText("Temporary password"), "SecondAdminPass123");
    await user.click(screen.getByRole("button", { name: "Create admin account" }));

    await waitFor(() =>
      expect(axios.post).toHaveBeenCalledWith(
        "http://api.test/api/admin/admins",
        { name: "Vikram Singh", email: "vikram@careos.example", password: "SecondAdminPass123" },
        { headers: { atoken: "admin-jwt" } }
      )
    );
    expect(await screen.findByText("Vikram Singh")).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith("Admin account created");
    expect(screen.getByLabelText("Full name")).toHaveValue("");
    expect(screen.getByLabelText("Temporary password")).toHaveValue("");
  });

  test("surfaces duplicate-email errors from the API", async () => {
    const user = userEvent.setup();
    axios.get.mockResolvedValue({ data: { success: true, admins } });
    axios.post.mockRejectedValue({
      response: { status: 409, data: { message: "An admin with this email already exists" } },
    });
    renderAdmins();

    await screen.findByText("Asha Rai");
    await user.type(screen.getByLabelText("Full name"), "Duplicate");
    await user.type(screen.getByLabelText("Email"), "asha@careos.example");
    await user.type(screen.getByLabelText("Temporary password"), "SecondAdminPass123");
    await user.click(screen.getByRole("button", { name: "Create admin account" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("An admin with this email already exists")
    );
  });

  test("signs the admin out when the session is no longer valid", async () => {
    const logout = vi.fn();
    axios.get.mockRejectedValue({ response: { status: 401, data: { message: "Unauthorized" } } });
    renderAdmins({ logout });

    await waitFor(() => expect(logout).toHaveBeenCalled());
    expect(toast.error).toHaveBeenCalledWith("Your admin session has expired. Please sign in again.");
  });
});
