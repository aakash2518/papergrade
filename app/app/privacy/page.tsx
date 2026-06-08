export default function PrivacyPage() {
    return (
        <div className="min-h-screen bg-black text-zinc-300 pt-24 pb-16 px-4">
            <div className="max-w-4xl mx-auto">
                <h1 className="text-4xl lg:text-5xl font-bold text-white mb-4">Privacy Policy</h1>
                <p className="text-zinc-500 mb-12">Last Updated: December 28, 2024</p>

                <div className="prose prose-invert prose-zinc max-w-none space-y-8">
                    <p className="text-lg text-zinc-400 leading-relaxed">
                        PaperGrade ("Platform", "We", "Us", "Our") values transparency regarding how data is collected, used, and processed.
                        This Privacy Policy explains how information is handled when you access or use our services.
                        By using PaperGrade, you consent to the practices described below.
                    </p>

                    {/* Section 1 */}
                    <section className="space-y-4">
                        <h2 className="text-2xl font-bold text-white">1. Information We Collect</h2>
                        <p className="text-zinc-400"><strong className="text-white">1.1</strong> We may collect the following categories of information:</p>
                        <ul className="list-disc list-inside space-y-2 text-zinc-400 ml-4">
                            <li>Personal information such as name, email address, class, board, and account credentials</li>
                            <li>Educational data including answer sheets, question papers, responses, evaluations, and feedback</li>
                            <li>Uploaded content such as images, PDFs, handwritten documents, and text inputs</li>
                            <li>Technical data including IP address, device information, browser type, usage logs, and interaction metadata</li>
                        </ul>
                        <p className="text-zinc-400"><strong className="text-white">1.2</strong> We may collect data directly from users or automatically through system interactions.</p>
                    </section>

                    {/* Section 2 */}
                    <section className="space-y-4">
                        <h2 className="text-2xl font-bold text-white">2. Purpose of Data Collection</h2>
                        <p className="text-zinc-400"><strong className="text-white">2.1</strong> Collected data is used for the following purposes:</p>
                        <ul className="list-disc list-inside space-y-2 text-zinc-400 ml-4">
                            <li>Providing, operating, and maintaining the Platform</li>
                            <li>Evaluating answer sheets and generating AI-based feedback</li>
                            <li>Improving system performance, accuracy, and user experience</li>
                            <li>Training, testing, and refining AI and machine learning models</li>
                            <li>Analytics, research, and internal audits</li>
                            <li>Security monitoring and abuse prevention</li>
                        </ul>
                    </section>

                    {/* Section 3 */}
                    <section className="space-y-4">
                        <h2 className="text-2xl font-bold text-white">3. AI Processing and Third-Party Services</h2>
                        <p className="text-zinc-400"><strong className="text-white">3.1</strong> PaperGrade utilizes third-party AI model providers, cloud infrastructure services, storage providers, and analytics tools to deliver functionality.</p>
                        <p className="text-zinc-400"><strong className="text-white">3.2</strong> Uploaded data may be transmitted to and processed by these third-party services in accordance with their respective privacy and security practices.</p>
                        <p className="text-zinc-400"><strong className="text-white">3.3</strong> PaperGrade does not control and is not responsible for how third-party providers internally process data.</p>
                    </section>

                    {/* Section 4 */}
                    <section className="space-y-4">
                        <h2 className="text-2xl font-bold text-white">4. Data Usage and Ownership</h2>
                        <p className="text-zinc-400"><strong className="text-white">4.1</strong> Users retain ownership of their original content.</p>
                        <p className="text-zinc-400"><strong className="text-white">4.2</strong> By using the Platform, users grant PaperGrade a non-exclusive, worldwide, royalty-free, perpetual license to use submitted data for:</p>
                        <ul className="list-disc list-inside space-y-2 text-zinc-400 ml-4">
                            <li>Platform operation and feature delivery</li>
                            <li>AI model training, fine-tuning, and evaluation</li>
                            <li>Research, analytics, and performance benchmarking</li>
                        </ul>
                        <p className="text-zinc-400"><strong className="text-white">4.3</strong> Anonymized or aggregated data may be used without limitation and retained indefinitely.</p>
                    </section>

                    {/* Section 5 */}
                    <section className="space-y-4">
                        <h2 className="text-2xl font-bold text-white">5. Data Storage and Retention</h2>
                        <p className="text-zinc-400"><strong className="text-white">5.1</strong> Data is stored using secure cloud-based infrastructure.</p>
                        <p className="text-zinc-400"><strong className="text-white">5.2</strong> PaperGrade retains personal and educational data for as long as necessary to provide services or fulfill operational purposes.</p>
                        <p className="text-zinc-400"><strong className="text-white">5.3</strong> Upon account deletion, identifiable personal data may be removed; however, anonymized or aggregated data may be retained indefinitely.</p>
                    </section>

                    {/* Section 6 */}
                    <section className="space-y-4">
                        <h2 className="text-2xl font-bold text-white">6. Data Security</h2>
                        <p className="text-zinc-400"><strong className="text-white">6.1</strong> Reasonable technical and organizational safeguards are implemented to protect data.</p>
                        <p className="text-zinc-400"><strong className="text-white">6.2</strong> Despite security measures, no system is completely secure. PaperGrade does not guarantee absolute protection against unauthorized access, breaches, or data loss.</p>
                    </section>

                    {/* Section 7 */}
                    <section className="space-y-4">
                        <h2 className="text-2xl font-bold text-white">7. Data Loss and Disclaimer</h2>
                        <p className="text-zinc-400"><strong className="text-white">7.1</strong> PaperGrade shall not be held liable for:</p>
                        <ul className="list-disc list-inside space-y-2 text-zinc-400 ml-4">
                            <li>Loss, corruption, or deletion of data</li>
                            <li>Unauthorized access due to cyber incidents</li>
                            <li>Service interruptions or infrastructure failures</li>
                            <li>Failures caused by third-party service providers</li>
                        </ul>
                        <p className="text-zinc-400"><strong className="text-white">7.2</strong> Users are responsible for maintaining backups of their data.</p>
                    </section>

                    {/* Section 8 */}
                    <section className="space-y-4">
                        <h2 className="text-2xl font-bold text-white">8. User Rights and Responsibilities</h2>
                        <p className="text-zinc-400"><strong className="text-white">8.1</strong> Users are responsible for ensuring that uploaded content does not violate laws, regulations, or third-party rights.</p>
                        <p className="text-zinc-400"><strong className="text-white">8.2</strong> Users must not upload sensitive personal data unless explicitly required by the Platform.</p>
                    </section>

                    {/* Section 9 */}
                    <section className="space-y-4">
                        <h2 className="text-2xl font-bold text-white">9. Children and Minors</h2>
                        <p className="text-zinc-400"><strong className="text-white">9.1</strong> PaperGrade may be used by minors for educational purposes.</p>
                        <p className="text-zinc-400"><strong className="text-white">9.2</strong> Use by minors implies consent from a parent, guardian, or authorized educational institution.</p>
                    </section>

                    {/* Section 10 */}
                    <section className="space-y-4">
                        <h2 className="text-2xl font-bold text-white">10. Changes to This Privacy Policy</h2>
                        <p className="text-zinc-400"><strong className="text-white">10.1</strong> PaperGrade reserves the sole right to modify, update, or replace this Privacy Policy at any time.</p>
                        <p className="text-zinc-400"><strong className="text-white">10.2</strong> Changes may be effective immediately upon posting.</p>
                        <p className="text-zinc-400"><strong className="text-white">10.3</strong> Continued use of the Platform constitutes acceptance of the updated Privacy Policy.</p>
                    </section>

                    {/* Section 11 */}
                    <section className="space-y-4">
                        <h2 className="text-2xl font-bold text-white">11. Legal Compliance</h2>
                        <p className="text-zinc-400"><strong className="text-white">11.1</strong> This Privacy Policy is governed by applicable laws of India unless otherwise required by jurisdiction.</p>
                    </section>

                    {/* Section 12 */}
                    <section className="space-y-4 pb-8 border-b border-zinc-800">
                        <h2 className="text-2xl font-bold text-white">12. Contact and Acknowledgment</h2>
                        <p className="text-zinc-400"><strong className="text-white">12.1</strong> By using PaperGrade, you acknowledge that you have read, understood, and agreed to this Privacy Policy.</p>
                    </section>

                    {/* Contact */}
                    <section className="pt-4">
                        <p className="text-zinc-500 text-sm">
                            If you have any questions about this Privacy Policy, please contact us at{' '}
                            <a href="mailto:devtoolastro@gmail.com" className="text-blue-400 hover:text-blue-300">devtoolastro@gmail.com</a>
                        </p>
                    </section>
                </div>
            </div>
        </div>
    );
}
