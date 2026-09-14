import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, ArrowRight, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { blogPosts } from '../data/blogPosts';
import BackClose from '../components/BackClose';

function Blog() {
  const [selectedBlogPost, setSelectedBlogPost] = useState<number | null>(null);

  return (
    <div className="min-h-screen app-bg">
      <nav className="bg-white/95 backdrop-blur-md shadow-lg sticky top-0 z-40">
        <div className="container mx-auto px-4 sm:px-6 py-4 flex justify-between items-center">
          <Link to="/" className="flex items-center gap-2 min-h-[44px]">
            <span className="font-bold text-xl text-gray-800">Грин Ворлд</span>
          </Link>
          <BackClose compact />
        </div>
      </nav>

      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <span className="text-sm font-semibold text-blue-500 tracking-wider">БЛОГ</span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-800 mt-2">
              Полезные <span className="text-transparent bg-gradient-to-r from-blue-500 to-green-500 bg-clip-text">статьи о воде</span>
            </h1>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {blogPosts.map((post, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="card-on-bg rounded-2xl p-6 shadow-sm border border-white/60 hover:shadow-lg transition-all flex flex-col"
              >
                <BookOpen className="w-8 h-8 text-blue-500 mb-3" />
                <h3 className="text-lg font-bold text-gray-800 mb-2">{post.title}</h3>
                <p className="text-gray-500 text-sm mb-4 flex-1">{post.excerpt}</p>
                <button
                  onClick={() => setSelectedBlogPost(index)}
                  className="inline-flex items-center gap-1 min-h-[44px] text-blue-600 font-semibold text-sm hover:text-blue-800 active:scale-95 transition"
                >
                  Читать полностью
                  <ArrowRight className="w-4 h-4" />
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <AnimatePresence>
        {selectedBlogPost !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedBlogPost(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-8 shadow-2xl max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-start mb-6 gap-4">
                <h2 className="text-2xl font-bold text-gray-800">{blogPosts[selectedBlogPost].title}</h2>
                <button onClick={() => setSelectedBlogPost(null)} className="flex items-center justify-center w-11 h-11 shrink-0 hover:bg-gray-100 rounded-full active:scale-95 transition">
                  <X className="w-6 h-6 text-gray-400" />
                </button>
              </div>
              <div className="text-gray-600 whitespace-pre-line leading-relaxed">
                {blogPosts[selectedBlogPost].content}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default Blog;

