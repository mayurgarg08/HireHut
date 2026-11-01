import mongoose from "mongoose";
import Media from "../models/Media.js";

// Absolute URL of this server as seen by the browser (localhost in dev, Render in production)
const publicBase = (req) => `${req.protocol}://${req.get("host")}`;

// Stores an uploaded multer file (memory storage) and returns its public URL
export const saveMedia = async (req, kind) => {
  const media = await Media.create({
    data: req.file.buffer,
    contentType: req.file.mimetype,
    size: req.file.size,
    filename: req.file.originalname,
    kind,
    owner: req.user._id,
  });
  return `${publicBase(req)}/api/media/${media._id}`;
};

// Deletes a previously stored file when a user replaces it (ignores external/legacy URLs)
export const deleteMediaByUrl = async (url, ownerId) => {
  const id = String(url || "").match(/\/api\/media\/([a-f0-9]{24})$/)?.[1];
  if (id) await Media.deleteOne({ _id: id, owner: ownerId }).catch(() => {});
};

// GET /api/media/:id
export const serveMedia = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).end();
  const media = await Media.findById(req.params.id).select("data contentType filename").lean();
  if (!media) return res.status(404).end();

  res.set({
    "Content-Type": media.contentType,
    // Each upload gets a new id, so the content behind a URL never changes
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
    ...(media.contentType === "application/pdf" && {
      "Content-Disposition": `inline; filename="${(media.filename || "file.pdf").replace(/"/g, "")}"`,
    }),
  });
  res.send(Buffer.from(media.data.buffer || media.data));
};
