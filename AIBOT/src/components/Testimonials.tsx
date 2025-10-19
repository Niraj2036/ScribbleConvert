import { Quote } from 'lucide-react';

const testimonials = [
  {
    quote: "Scribble Convert has completely transformed how I digitize handwritten notes. The AI transcription is fast and impressively accurate!",
    author: "Dr. Sarah Miller",
    title: "Research Scientist",
  },
  {
    quote: "I can now convert stacks of handwritten pages into editable digital documents in minutes. It saves me hours of tedious work.",
    author: "Michael Chen",
    title: "Business Analyst",
  },
  {
    quote: "I trust Scribble Convert with my sensitive handwritten notes. Secure, efficient, and the AI understands my handwriting surprisingly well.",
    author: "Lisa Rodriguez",
    title: "Legal Consultant",
  },
]
;

export function Testimonials() {
  return (
    <section className="py-20 lg:py-32 relative">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-bold text-white mb-4">
            What Our Users Say
          </h2>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {testimonials.map((testimonial, index) => (
            <div key={index} className="group">
              <div className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-white/10 hover:border-white/20 transition-all duration-300 hover:bg-white/10 h-full flex flex-col">
                <div className="mb-6">
                  <Quote className="w-8 h-8 text-blue-400/60 mb-4" />
                  <p className="text-white/80 leading-relaxed italic">
                    "{testimonial.quote}"
                  </p>
                </div>
                <div className="mt-auto">
                  <div className="flex items-center">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full flex items-center justify-center mr-4">
                      <span className="text-white font-semibold">
                        {testimonial.author.split(' ').map(n => n[0]).join('')}
                      </span>
                    </div>
                    <div>
                      <div className="text-white font-semibold">
                        {testimonial.author}
                      </div>
                      <div className="text-white/60 text-sm">
                        {testimonial.title}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}