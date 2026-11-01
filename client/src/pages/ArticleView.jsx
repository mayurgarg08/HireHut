import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion, useScroll, useSpring } from "framer-motion";
import { ArrowLeft, Clock, Calendar, Sparkles } from "lucide-react";
import TopNav from "../components/TopNav";
import SideNav from "../components/SideNav";
import axiosInstance from "../api/axios";

export default function ArticleView() {
  const { id } = useParams();
  const [isOpen, setIsOpen] = useState(false);
  const [post, setPost] = useState(null);
  const [error, setError] = useState("");
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  useEffect(() => {
    axiosInstance
      .get(`/posts/${id}`)
      .then(({ data }) => {
        setPost(data.data);
        axiosInstance.post(`/posts/${id}/click`).catch(() => {});
      })
      .catch(() => setError("This article doesn't exist or is no longer available."));
  }, [id]);

  const pub = post?.public;

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <motion.div className="fixed left-0 right-0 top-[64px] z-40 h-1 origin-left bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600" style={{ scaleX: progress }} />
      <SideNav isOpen={isOpen} />
      <main className={`mt-[65px] w-full flex-1 transition-all duration-300 ${isOpen ? "md:ml-60" : "md:ml-16"}`}>
        <TopNav setIsOpen={setIsOpen} isOpen={isOpen} />

        <div className="mx-auto max-w-3xl px-6 py-10">
          <Link to="/articles" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700">
            <ArrowLeft className="h-4 w-4" /> All articles
          </Link>

          {error ? (
            <div className="rounded-2xl bg-white p-10 text-center shadow-lg">
              <p className="text-gray-600">{error}</p>
            </div>
          ) : !post ? (
            <div className="space-y-4">
              <div className="h-64 animate-pulse rounded-3xl bg-white/80" />
              <div className="h-8 w-3/4 animate-pulse rounded bg-white/80" />
              <div className="h-4 animate-pulse rounded bg-white/80" />
            </div>
          ) : (
            <motion.article initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-3xl bg-white shadow-xl">
              {post.coverImage ? (
                <img src={post.coverImage} alt="" className="h-72 w-full object-cover" />
              ) : (
                <div className="h-40 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600" />
              )}
              <div className="p-8 md:p-12">
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 px-3 py-1 text-xs font-bold text-white">
                  <Sparkles className="h-3 w-3" /> Posted on HireHut
                </span>
                <h1 className="mt-4 text-3xl font-extrabold leading-tight text-gray-900 md:text-4xl">{post.title}</h1>
                {post.description && <p className="mt-3 text-lg text-gray-600">{post.description}</p>}

                <div className="mt-6 flex flex-wrap items-center gap-4 border-y border-gray-100 py-4 text-sm text-gray-500">
                  <span className="flex items-center gap-2">
                    <img
                      src={pub?.author?.profileImage || `https://ui-avatars.com/api/?name=${encodeURIComponent(post.organization)}&background=4F46E5&color=fff`}
                      alt=""
                      className="h-9 w-9 rounded-full object-cover"
                    />
                    <span className="font-semibold text-gray-800">{post.organization}</span>
                  </span>
                  <span className="flex items-center gap-1"><Calendar className="h-4 w-4" /> {new Date(post.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</span>
                  <span className="flex items-center gap-1"><Clock className="h-4 w-4" /> {pub?.readingTime} min read</span>
                </div>

                {/* Plain text with preserved paragraphs, never injected as HTML */}
                <div className="mt-8 whitespace-pre-wrap text-[17px] leading-8 text-gray-800">{post.content}</div>

                {post.tags?.length > 0 && (
                  <div className="mt-10 flex flex-wrap gap-2">
                    {post.tags.map((t) => (
                      <span key={t} className="rounded-full bg-pink-50 px-3 py-1 text-sm font-medium text-pink-700">#{t}</span>
                    ))}
                  </div>
                )}
              </div>
            </motion.article>
          )}
        </div>
      </main>
    </div>
  );
}
