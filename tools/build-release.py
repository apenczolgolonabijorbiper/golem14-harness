"""Build and test the standalone harness distribution."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile
import runpy

ROOT = Path(__file__).resolve().parents[1]
FILES = (
    'docs/NODE_RUNTIME.md', 'docs/validation/node-runtime-linux.json', 'tools/assess-core-followups.mjs', 'docs/CORE_FOLLOWUP_DECISIONS.md',
    'cognition/assessments/core-followups/input.json',
    'cognition/assessments/core-followups/results-linux.json',
    'server/memory-contract.mjs', 'server/provider-memory.mjs', 'server/provider-validation.mjs',
    'docs/validation/processed-transfer-linux-2026-11-25.log', 'schemas/processed-transfer.schema.json', 'server/processed-transfer.mjs', 'server/processed-transfer.test.mjs', 'docs/PROCESSED_TRANSFER.md',
    'server/memory-transfer.mjs', 'server/observation.mjs', 'processor/provider-tool.mjs',
    'adapters/reference-json/provider.mjs', 'adapters/template/memory-provider.mjs',
    'adapters/conformance/provider-suite.mjs', 'adapters/conformance/provider.test.mjs',
    'adapters/conformance/providers/corpus.mjs', 'adapters/conformance/providers/record-provider.mjs',
    'docs/MEMORY_PROVIDERS.md', 'docs/MEMORY_PROVIDER_ACCEPTANCE.md',
    'docs/validation/memory-providers-linux-2026-11-24.log',
    'server/cognitive-task.mjs', 'server/cognitive-reference.mjs', 'server/cognitive-task.test.mjs',
    'server/cognitive-execution.mjs', 'server/cep-json.mjs',
    'processor/cognitive-tool.mjs', 'integration/COGNITIVE_TASK.sudo.md',
    'server/cognitive-evaluation.test.mjs',
    'docs/COGNITIVE_TASKS.md', 'docs/COGNITIVE_CONFORMANCE.md',
    'docs/COGNITIVE_EXECUTION.md', 'docs/adr/0001-cognitive-execution.md',
    'schemas/cognitive-task.schema.json', 'schemas/cognitive-result.schema.json',
    'schemas/cognitive-learning.schema.json', 'schemas/cognitive-context.schema.json',
    'cognition/conformance/cases.mjs', 'cognition/conformance/vendor-evaluation.json', 'cognition/conformance/vendor-input.json', 'tools/evaluate-cognition.mjs',
    'cognition/conformance/chatgpt-work/fresh-2026-11-23/README.md',
    'cognition/conformance/chatgpt-work/fresh-2026-11-23/SHA256SUMS',
    'cognition/conformance/chatgpt-work/fresh-2026-11-23/evaluator-input.json',
    'cognition/conformance/chatgpt-work/fresh-2026-11-23/executor-request.json',
    'cognition/conformance/chatgpt-work/fresh-2026-11-23/integrity-report.json',
    'cognition/conformance/chatgpt-work/fresh-2026-11-23/release-validation.log',
    'cognition/conformance/chatgpt-work/fresh-2026-11-23/response.json',
    'cognition/conformance/chatgpt-work/fresh-2026-11-23/run-metadata.json',
    'cognition/conformance/chatgpt-work/fresh-2026-11-23/semantic-review.json',
    'server/memory-timings.test.mjs',
    'server/cycle-artifacts.mjs',
    'server/application-source.mjs',
    'processor/source-bundle.mjs',
    'server/application-source.test.mjs',
    'docs/APPLICATION_SOURCES.md',
    'server/guidance.mjs',
    'server/profile-inspection.mjs',
    'server/profile-inspection.test.mjs',
    'server/purpose-guidance.test.mjs',
    'server/profile-lifecycle.test.mjs',
    'integration/SETUP.profile.md',
    'server/software-development-template.test.mjs',
    'profiles/templates/software-development-tfs-git/README.md',
    'profiles/templates/software-development-tfs-git/golem.config.json',
    'profiles/templates/software-development-tfs-git/profiles/core.md',
    'profiles/templates/software-development-tfs-git/profiles/work-items.md',
    'profiles/templates/software-development-tfs-git/profiles/git-history.md',
    'profiles/templates/software-development-tfs-git/profiles/chat.md',
    'profiles/templates/software-development-tfs-git/profiles/vocabulary.json',
    'profiles/templates/software-development-tfs-git/fixtures/observations.json',
    'profiles/templates/software-development-tfs-git/fixtures/expected.json',

    'README.md', 'VERSION', 'LICENSE', 'docs/RELEASE_NOTES.md', 'tools/test-doc-contracts.py',
    'docs/architecture-explorer.html',
    'docs/EXTRACTION.md', 'docs/MEMORY_MODEL.md', 'docs/PROCESSING.md',
    'docs/PROVENANCE.md', 'docs/ARCHITECTURE_MAPPING.md',
    'docs/CHATGPT_WORK.md', 'docs/CODEX.md', 'docs/DIRECTORY_LAYOUT.md',
    'integration/SETUP.work.md', 'integration/SETUP.codex.md',
    'integration/SETUP.instance.md', 'integration/install-host.mjs',
    'integration/install-codex.mjs', 'integration/test-install-codex.py',
    'integration/AGENTS.application.md', 'integration/install-cursor.mjs',
    'integration/test-install-cursor.py',
    'processor/index-core.cjs', 'processor/init-instance.mjs', 'processor/memory-tool.mjs', 'processor/process.mjs',
    'processor/test-observation-portability.py', 'processor/test-validation.py', 'processor/indexer.test.mjs', 'integration/host-block.md', 'integration/cursor-rule.mdc',
    'schemas/memory-graph.schema.json', 'schemas/hypotheses.schema.json',
    'server/operation-metrics.mjs', 'server/adapter-performance.test.mjs',
    'processor/write-candidate.mjs', 'server/candidate-writer.test.mjs',
    'tools/benchmark-cycle.mjs', 'docs/PERFORMANCE.md',
    'server/candidate-merge.mjs', 'server/candidate-merge.test.mjs', 'docs/CANDIDATE_MERGE.md',
    'server/core-policies.mjs', 'server/hypotheses.mjs', 'server/core-priorities.test.mjs',
    'tools/benchmark-capacity.mjs', 'tools/measure-cli.mjs', 'tools/intake-example.mjs', 'server/intake.test.mjs',
    'docs/ANALYSIS_WORKFLOW.md', 'docs/INTAKE_PROVENANCE.md', 'docs/CAPACITY_BENCHMARKS.md',
    'server/claim-validation.test.mjs', 'server/memory-core.test.mjs', 'server/cognitive-task.test.mjs',
    'server/memory-model.mjs', 'server/application-profile.mjs', 'server/instance-layout.mjs',
    'server/neutral-core.test.mjs', 'server/subprocess.mjs', 'server/subprocess.test.mjs',
    'server/domain-memory.test.mjs', 'server/test-fixtures.mjs',
    'adapters/reference-git/adapter.mjs', 'adapters/template/adapter.mjs',
    'adapters/conformance/adapter.test.mjs',
    'docs/INSTANCE_LAYOUT.md', 'docs/UPGRADE_0_6.md', 'docs/ADAPTERS.md', 'docs/APPLICATION_PROFILES.md', 'docs/UPGRADE_0_5.md',
)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def release_entries():
    # Direct local builds and CI both package a fresh page. Generator/template
    # stay repository-only; only the output enters the integrity manifest.
    subprocess.run([sys.executable, str(ROOT / 'tools/build-explorer.py')], check=True)
    entries = {name: (ROOT / name).read_bytes() for name in FILES}
    # Ship the complete portable contract and its verifier; hashes cover every
    # normative input and the checks run again from the extracted package.
    for directory in ['portability', 'tools/portability', 'cognition/cep',
                      'cognition/conformance/cep-prototype-2026-12-02']:
        for path in sorted((ROOT / directory).rglob('*')):
            if path.is_file() and '__pycache__' not in path.parts:
                entries[path.relative_to(ROOT).as_posix()] = path.read_bytes()
    for schema in sorted((ROOT / 'schemas').glob('cep-*.schema.json')):
        entries[schema.relative_to(ROOT).as_posix()] = schema.read_bytes()
    entries['AGENTS.md'] = (ROOT / 'integration/AGENTS.distribution.md').read_bytes()
    return entries


def build(output):
    checksum = output.with_suffix(output.suffix + '.sha256')
    if output.exists() or checksum.exists():
        raise FileExistsError('Choose an unused output filename')
    metadata = runpy.run_path(str(ROOT / 'tools/test-doc-contracts.py'))
    metadata['validate_release_metadata']((ROOT / 'VERSION').read_text().strip(),
        (ROOT / 'README.md').read_text(encoding='utf-8'),
        (ROOT / 'docs/RELEASE_NOTES.md').read_text(encoding='utf-8'))
    parity = runpy.run_path(str(ROOT / 'tools/portability/check-parity.py'))
    parity_status = parity['check']()
    entries = release_entries()
    manifest = {
        'version': entries['VERSION'].decode().strip(),
        'schema_version': 1,
        'provenance': 'docs/PROVENANCE.md',
        'portability': {**parity_status, 'conformance': 'passed-before-archive-publication',
                        'evidence': 'portability/evidence/parity.json',
                        'goldens': 'portability/fixtures/cases.json',
                        'stateful': 'portability/fixtures/scenarios.json'},
        'files': {name: digest(data) for name, data in entries.items()},
    }
    entries['RELEASE.json'] = (json.dumps(manifest, indent=2, sort_keys=True) + '\n').encode()
    with tempfile.TemporaryDirectory() as temporary:
        stage = Path(temporary)
        for name, data in entries.items():
            path = stage / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        subprocess.run([sys.executable, 'tools/portability/check-parity.py'], cwd=stage, check=True)
        subprocess.run([sys.executable, 'tools/portability/test-parity.py'], cwd=stage, check=True)
        subprocess.run(['node', 'tools/portability/conformance.mjs'], cwd=stage, check=True)
        subprocess.run(['node', '--test', 'tools/portability/scenarios.test.mjs'], cwd=stage, check=True,
                       env={**os.environ, 'GOLEM_PYTHON': os.environ.get('GOLEM_PYTHON', sys.executable)})
        subprocess.run(['node', '--test', 'processor/indexer.test.mjs', 'server/memory-core.test.mjs', 'server/cognitive-task.test.mjs',
                        'server/cognitive-evaluation.test.mjs', 'cognition/cep/contract.test.mjs', 'cognition/cep/runtime.test.mjs', 'cognition/cep/prototype.test.mjs', 'server/application-source.test.mjs', 'server/processed-transfer.test.mjs',
                        'server/profile-inspection.test.mjs',
                        'server/software-development-template.test.mjs',
                        'server/purpose-guidance.test.mjs',
                        'server/profile-lifecycle.test.mjs',

                        'server/claim-validation.test.mjs', 'server/domain-memory.test.mjs', 'server/candidate-merge.test.mjs',
                        'server/adapter-performance.test.mjs', 'server/candidate-writer.test.mjs', 'server/memory-timings.test.mjs',
                        'adapters/conformance/adapter.test.mjs', 'adapters/conformance/provider.test.mjs', 'server/neutral-core.test.mjs', 'server/subprocess.test.mjs', 'server/core-priorities.test.mjs', 'server/intake.test.mjs'],
                       cwd=stage, check=True, env={**os.environ, 'GOLEM_PYTHON': os.environ.get('GOLEM_PYTHON', sys.executable)})
        subprocess.run(['node', 'tools/assess-core-followups.mjs'], cwd=stage, check=True,
                       env={**os.environ, 'GOLEM_PYTHON': os.environ.get('GOLEM_PYTHON', sys.executable)})
        for script in ['tools/test-doc-contracts.py', 'processor/test-validation.py', 'processor/test-observation-portability.py',
                       'integration/test-install-cursor.py', 'integration/test-install-codex.py']:
            subprocess.run([sys.executable, script], cwd=stage, check=True)
    with zipfile.ZipFile(output, 'x') as archive:
        for name, data in sorted(entries.items()):
            info = zipfile.ZipInfo('golem-harness/' + name, (2020, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    with checksum.open('x', encoding='utf-8', newline='\n') as stream:
        stream.write(f'{digest(output.read_bytes())}  {output.name}\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', required=True, type=Path)
    build(parser.parse_args().output)
