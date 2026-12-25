import { useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";
import {
  LuCheckCheck,
  LuInbox,
  LuMail,
  LuPencil,
  LuSend,
  LuTrash2,
  LuX,
} from "react-icons/lu";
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

  const repliedCount = messages.filter((message) => message.replied).length;

  return (
    <div className="bg-canvas pb-16 pt-10 sm:pb-20 sm:pt-12">
      <div className="container-page max-w-5xl">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Support</p>
            <h1 className="mt-3 font-display text-4xl font-medium tracking-tight text-ink sm:text-[2.75rem] sm:leading-[1.08]">
              My messages
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted">Messages you&apos;ve sent to the CareOS team.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="badge badge-neutral !px-3 !py-1.5 !text-xs">
              <LuMail className="h-3.5 w-3.5" aria-hidden="true" />
              {messages.length} message{messages.length === 1 ? "" : "s"}
            </span>
            {repliedCount > 0 && (
              <span className="badge badge-success !px-3 !py-1.5 !text-xs">
                <LuCheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {repliedCount} replied
              </span>
            )}
          </div>
        </header>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <section className="card overflow-hidden lg:sticky lg:top-24" aria-labelledby="new-message-heading">
            <div className="border-b border-line bg-surface-2/60 px-6 py-5">
              <h2 id="new-message-heading" className="flex items-center gap-2 font-display text-2xl font-medium tracking-tight text-ink">
                <LuSend className="h-5 w-5 text-primary" aria-hidden="true" />
                Send a new message
              </h2>
              <p className="mt-1 text-xs text-muted">We usually reply within one to two working days.</p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-6">
              <div>
                <label htmlFor="msg-name" className="label">Your name</label>
                <input id="msg-name" name="name" value={form.name} onChange={handleChange} required className="input" />
              </div>
              <div>
                <label htmlFor="msg-email" className="label">Your email</label>
                <input id="msg-email" name="email" type="email" value={form.email} onChange={handleChange} required className="input" />
              </div>
              <div>
                <label htmlFor="msg-subject" className="label">Subject</label>
                <input id="msg-subject" name="subject" value={form.subject} onChange={handleChange} required maxLength={150} className="input" placeholder="What is this about?" />
              </div>
              <div>
                <label htmlFor="msg-body" className="label">Message</label>
                <textarea id="msg-body" name="message" rows={4} value={form.message} onChange={handleChange} required maxLength={2000} className="input resize-y" placeholder="Write your message…" />
              </div>
              <button type="submit" disabled={submitting} className="btn-primary w-full">
                <LuSend className="h-4 w-4" aria-hidden="true" />
                {submitting ? "Sending…" : "Send message"}
              </button>
            </form>
          </section>

          <section aria-labelledby="sent-messages-heading">
            <div className="flex items-center justify-between">
              <h2 id="sent-messages-heading" className="font-display text-2xl font-medium tracking-tight text-ink">Sent messages</h2>
            </div>

            {messagesLoading && messages.length === 0 ? (
              <div className="mt-4 flex flex-col gap-3" aria-hidden="true">
                <div className="skeleton h-32" />
                <div className="skeleton h-32" />
              </div>
            ) : messages.length === 0 ? (
              <div className="card mt-4 flex flex-col items-center px-6 py-12 text-center">
                <span className="icon-tile h-12 w-12" aria-hidden="true">
                  <LuInbox className="h-5 w-5" />
                </span>
                <p className="mt-4 text-sm font-semibold text-ink">No messages yet</p>
                <p className="mt-1 max-w-xs text-sm leading-6 text-muted">
                  Send one using the form, or use the <Link to="/contact" className="link">contact page</Link>.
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
                        <div className="flex flex-wrap gap-2">
                          <button type="button" onClick={() => handleUpdate(msg._id)} disabled={savingEdit} className="btn-primary btn-sm">
                            {savingEdit ? "Saving…" : "Save changes"}
                          </button>
                          <button type="button" onClick={() => setEditId(null)} className="btn-secondary btn-sm">
                            <LuX className="h-3.5 w-3.5" aria-hidden="true" />
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[15px] font-semibold tracking-tight text-ink">{msg.subject}</p>
                            <p className="mt-0.5 text-xs text-muted">
                              {new Date(msg.date || msg.createdAt).toLocaleString()} · {msg.name}
                            </p>
                          </div>
                          <span className={`badge ${msg.replied ? "badge-success" : "badge-neutral"}`}>
                            {msg.replied ? "Replied" : "Sent"}
                          </span>
                        </div>
                        <p className="mt-3 whitespace-pre-line break-words text-sm leading-6 text-muted">{msg.message}</p>
                        {msg.reply && (
                          <div className="mt-4 rounded-2xl border border-success-line bg-success-soft p-4 text-sm text-ink">
                            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-success">
                              <LuCheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              Reply from CareOS
                            </p>
                            <p className="mt-1.5 whitespace-pre-line break-words leading-6">{msg.reply}</p>
                          </div>
                        )}
                        <div className="mt-4 flex gap-2 border-t border-line pt-4">
                          <button
                            type="button"
                            onClick={() => {
                              setEditId(msg._id);
                              setEditData({ subject: msg.subject, message: msg.message });
                            }}
                            className="btn-secondary btn-sm"
                          >
                            <LuPencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(msg._id)}
                            className="btn-danger"
                          >
                            <LuTrash2 className="h-3.5 w-3.5" aria-hidden="true" />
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
    </div>
  );
};

export default MyMessages;
