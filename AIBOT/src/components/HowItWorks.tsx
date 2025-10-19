import { Upload, MessageCircle, Lightbulb } from 'lucide-react';

const steps = [
  {
    icon: Upload,
    title: 'Upload File',
    description: 'Easily upload handwritten notes, PDFs, or images securely to begin the conversion.',
  },
  {
    icon: MessageCircle,
    title: 'AI Transcription',
    description: 'Our smart AI reads your handwriting and converts it into clean, editable text.',
  },
  {
    icon: Lightbulb,
    title: 'Export & Use',
    description: 'Download your digitized document as a PDF or DOCX — ready to share or edit.',
  },
]
;

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 lg:py-32 relative">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-bold text-white mb-4">
            How It Works
          </h2>
        </div>
        
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <div key={index} className="text-center group">
                <div className="relative mb-8">
                  <div className="w-20 h-20 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-full flex items-center justify-center mx-auto backdrop-blur-sm border border-white/10 group-hover:border-blue-400/50 transition-all duration-300">
                    <Icon className="w-10 h-10 text-blue-400 group-hover:text-blue-300 transition-colors" />
                  </div>
                  {index < steps.length - 1 && (
                    <div className="hidden md:block absolute top-10 left-full w-full h-0.5 bg-gradient-to-r from-white/20 to-transparent"></div>
                  )}
                </div>
                <h3 className="text-xl font-semibold text-white mb-4">
                  {step.title}
                </h3>
                <p className="text-white/70 leading-relaxed">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}