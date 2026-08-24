import sys
code = open('e:/doctor_finding/medifind-auth/src/pages/dashboard/UserDashboard.jsx', 'r', encoding='utf-8').read()

idx = code.find('<h3>Exercise</h3>')
if idx == -1:
    print('Exercise not found')
    sys.exit(1)

idx2 = code.find('<h4>Services</h4>', idx)
if idx2 == -1:
    print('Services not found')
    sys.exit(1)

new_block_head = '''<h3>Exercise</h3>
                                <p>Learn about regular exercise and healthy lifestyle habits.</p>
                                <a href="#">Read More ?</a>
                            </div>
                        </div>
                    </section>
'''

with open('C:/Users/Animesh Pramanik/.gemini/antigravity/brain/2198fb54-75a9-4fe9-a022-70876d20bd97/scratch/fix_block.txt', 'r', encoding='utf-8') as f:
    new_block_body = f.read()

new_code_full = code[:idx] + new_block_head + new_block_body + code[idx2:]
with open('e:/doctor_finding/medifind-auth/src/pages/dashboard/UserDashboard.jsx', 'w', encoding='utf-8') as f:
    f.write(new_code_full)
print('Fixed completely')
