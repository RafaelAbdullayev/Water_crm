import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import Faq from '../components/Faq';
import BackClose from '../components/BackClose';

function FaqPage() {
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

      <section className="py-14 md:py-20">
        <div className="container mx-auto px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-8 md:mb-12"
          >
            <span className="text-sm font-semibold text-blue-500 tracking-wider">FAQ</span>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-800 mt-2">
              Частые <span className="text-transparent bg-gradient-to-r from-blue-500 to-green-500 bg-clip-text">вопросы</span>
            </h1>
            <p className="text-gray-500 mt-4">Не нашли ответ? Свяжитесь с нами — контакты на главной</p>
          </motion.div>

          <Faq />
        </div>
      </section>
    </div>
  );
}

export default FaqPage;

