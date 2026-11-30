"use client";

import { Globe, FileText, Smartphone, Users } from "lucide-react";

const problems = [
  {
    icon: Globe,
    title: "Language Barriers",
    description: "English-dominated portals exclude millions of native speakers",
  },
  {
    icon: FileText,
    title: "Complex Terminology",
    description: "Bureaucratic jargon makes schemes incomprehensible",
  },
  {
    icon: Smartphone,
    title: "Low Digital Literacy",
    description: "Form-driven interfaces exclude non-technical users",
  },
  {
    icon: Users,
    title: "Access Gap",
    description: "The most vulnerable are least likely to benefit",
  },
];

export function ProblemStatement() {
  return (
    <section className="py-20 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold mb-4 tracking-tighter text-foreground">
            The Problem We're Solving
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Millions of citizens in rural and semi-urban communities fail to access
            vital government schemes. Existing portals are text-heavy and form-driven,
            excluding the very people they are meant to serve.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {problems.map((problem) => (
            <div
              key={problem.title}
              className="group p-6 text-center rounded-3xl bg-card border border-border/50 shadow-lg"
            >
              <div className="w-14 h-14 rounded-2xl bg-card border border-border/40 flex items-center justify-center mx-auto mb-6 shadow-sm">
                <problem.icon className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-lg font-bold text-foreground mb-3 tracking-tight">
                {problem.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {problem.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
