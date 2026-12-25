import { useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";
import { AppContext } from "../context/AppContext";
import { usePageMeta } from "../hooks/usePageMeta";

const MyMessages = () => {
  const { userData, token, backendUrl, messages, messagesLoading, getUserMessages, sendMessage } =
    useContext(AppContext);

  const [form, setForm] = useState({
    name: userData?.name || "",
    email: userData?.email || "",
    subject: "",
    message: "",
  });
  const [editId, setEditId] = useState(null);
  const [editData, setEditData] = useState({ subject: "", message: "" });
  const [submitting, setSubmitting] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  usePageMeta({
    title: "My messages",
    description: "View and manage the messages you've sent to the CareOS care team.",
    path: "/my-messages",
    noindex: true,
  });

  useEffect(() => {
    if (userData?._id) getUserMessages(userData._id);
  }, [userData?._id, getUserMessages]);

  // Keep the name/email fields in sync once the profile loads.
  useEffect(() => {
    if (userData) {
      setForm((previous) => ({
        ...previous,
        name: previous.name || userData.name || "",
        email: previous.email || userData.email || "",
      }));
    }
  }, [userData]);

  const handleChange = (event) =>
    setForm((previous) => ({ ...previous, [event.target.name]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!userData) return;
    setSubmitting(true);
    const ok = await sendMessage({
      name: form.name.trim() || userData.name,
      email: form.email.trim() || userData.email,
      subject: form.subject.trim(),
      message: form.message.trim(),
    });
    if (ok) {
      setForm((previous) => ({ ...previous, subject: "", message: "" }));
      getUserMessages(userData._id);
    }
    setSubmitting(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this message? This cannot be undone.")) return;
    try {
      const { data } = await axios.delete(`${backendUrl}/api/contact/delete/${id}`, {
        headers: { token },
      });
      if (data.success) {
        toast.success("Message deleted");
        getUserMessages(userData._id);
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not delete the message.");
    }
  };

  const handleUpdate = async (id) => {
    if (!editData.subject.trim()) {
      toast.error("Please add a subject before saving.");
      return;
    }
    if (editData.message.trim().length < 3) {
      toast.error("Please write a message before saving.");
      return;
    }
    setSavingEdit(true);
    try {
      const { data } = await axios.put(
        `${backendUrl}/api/contact/update/${id}`,
        { subject: editData.subject.trim(), message: editData.message.trim() },
        { headers: { token } }
      );
      if (data.success) {
        toast.success("Message updated");
        setEditId(null);
        getUserMessages(userData._id);
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not update the message.");
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="bg-surface py-10 sm:py-14">
      <div className="container-page max-w-3xl">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">My messages</h1>
            <p className="mt-1 text-sm text-muted">Messages you&apos;ve sent to the CareOS team.</p>
          </div>
          <span className="rounded-full border border-primary-100 bg-primary-50 px-3.5 py-1 text-xs font-semibold text-primary">
            {messages.length} message{messages.length === 1 ? "" : "s"}
          </span>
        </header>

        <section className="card mt-8 p-6" aria-labelledby="new-message-heading">
          <h2 id="new-message-heading" className="text-lg font-semibold text-ink">Send a new message</h2>
          <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="msg-name" className="label">Your name</label>
                <input id="msg-name" name="name" value={form.name} onChange={handleChange} required className="input" />
              </div>
              <div>
                <label htmlFor="msg-email" className="label">Your email</label>
                <input id="msg-email" name="email" type="email" value={form.email} onChange={handleChange} required className="input" />
              </div>
            </div>
            <div>
              <label htmlFor="msg-subject" className="label">Subject</label>
              <input id="msg-subject" name="subject" value={form.subject} onChange={handleChange} required maxLength={150} className="input" />
            </div>
            <div>
              <label htmlFor="msg-body" className="label">Message</label>
              <textarea id="msg-body" name="message" rows={4} value={form.message} onChange={handleChange} required maxLength={2000} className="input resize-y" />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary self-start">
              {submitting ? "Sending…" : "Send message"}
            </button>
          </form>
        </section>

        <section className="mt-8" aria-labelledby="sent-messages-heading">
          <h2 id="sent-messages-heading" className="text-lg font-semibold text-ink">Sent messages</h2>

          {messagesLoading && messages.length === 0 ? (
            <div className="mt-4 flex flex-col gap-3" aria-hidden="true">
              <div className="h-28 animate-pulse rounded-2xl border border-line bg-white" />
              <div className="h-28 animate-pulse rounded-2xl border border-line bg-white" />
            </div>
          ) : messages.length === 0 ? (
            <div className="card mt-4 px-6 py-12 text-center">
              <p className="text-sm font-semibold text-ink">No messages yet</p>
              <p className="mt-1 text-sm text-muted">
                Send one above, or use the <Link to="/contact" className="font-semibold text-primary hover:text-primary-700">contact page</Link>.
              </p>
            </div>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {messages.map((msg) => (
                <li key={msg._id} className="card p-5">
                  {editId === msg._id ? (
                    <div className="flex flex-col gap-3">
                      <div>
                        <label htmlFor={`edit-subject-${msg._id}`} className="label">Subject</label>
                        <input
                          id={`edit-subject-${msg._id}`}
                          value={editData.subject}
                          onChange={(event) => setEditData({ ...editData, subject: event.target.value })}
                          className="input"
                        />
                      </div>
                      <div>
                        <label htmlFor={`edit-body-${msg._id}`} className="label">Message</label>
                        <textarea
                          id={`edit-body-${msg._id}`}
                          rows={4}
                          value={editData.message}
                          onChange={(event) => setEditData({ ...editData, message: event.target.value })}
                          className="input resize-y"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => handleUpdate(msg._id)} disabled={savingEdit} className="btn-primary px-4 py-2 text-xs">
                          {savingEdit ? "Saving…" : "Save changes"}
                        </button>
                        <button type="button" onClick={() => setEditId(null)} className="btn-secondary px-4 py-2 text-xs">
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink">{msg.subject}</p>
                          <p className="mt-0.5 text-xs text-muted">
                            {new Date(msg.date || msg.createdAt).toLocaleString()} · {msg.name}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            msg.replied
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {msg.replied ? "Replied" : "Sent"}
                        </span>
                      </div>
                      <p className="mt-3 whitespace-pre-line break-words text-sm leading-6 text-muted">{msg.message}</p>
                      {msg.reply && (
                        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                          <p className="text-xs font-semibold uppercase tracking-wider">Reply from CareOS</p>
                          <p className="mt-1 whitespace-pre-line break-words">{msg.reply}</p>
                        </div>
                      )}
                      <div className="mt-4 flex gap-2 border-t border-line pt-4">
                        <button
                          type="button"
                          onClick={() => {
                            setEditId(msg._id);
                            setEditData({ subject: msg.subject, message: msg.message });
                          }}
                          className="btn-secondary px-4 py-2 text-xs"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(msg._id)}
                          className="inline-flex items-center justify-center rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default MyMessages;
