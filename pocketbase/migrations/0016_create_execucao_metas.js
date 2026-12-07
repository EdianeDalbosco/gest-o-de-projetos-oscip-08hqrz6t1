migrate(
  (app) => {
    const projetosCol = app.findCollectionByNameOrId('projetos')
    const secretariasCol = app.findCollectionByNameOrId('secretarias')

    const execucao = new Collection({
      name: 'execucao_metas',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        {
          name: 'projeto',
          type: 'relation',
          collectionId: projetosCol.id,
          maxSelect: 1,
          required: true,
        },
        {
          name: 'secretaria',
          type: 'relation',
          collectionId: secretariasCol.id,
          maxSelect: 1,
        },
        { name: 'competencia', type: 'text', required: true },
        { name: 'meta', type: 'text', required: true },
        { name: 'quantidade_alvo', type: 'number' },
        { name: 'quantidade_realizada', type: 'number' },
        { name: 'observacao', type: 'text' },
        { name: 'criado_por', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_execucao_metas_projeto ON execucao_metas (projeto)',
        'CREATE INDEX idx_execucao_metas_competencia ON execucao_metas (competencia)',
        'CREATE UNIQUE INDEX idx_execucao_metas_unicidade ON execucao_metas (projeto, competencia, meta)',
      ],
    })
    app.save(execucao)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('execucao_metas')
      app.delete(col)
    } catch (_) {}
  },
)
