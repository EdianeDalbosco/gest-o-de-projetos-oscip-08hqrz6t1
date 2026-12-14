// Adiciona o campo opcional `descricao` (texto livre, máx. 500 caracteres)
// à coleção users — usado como "Descrição / Observações" no cadastro/edição
// de usuários e exibido na listagem via tooltip.
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('users')
    if (!col.fields.getByName('descricao')) {
      col.fields.add(new TextField({ name: 'descricao', max: 500 }))
      app.save(col)
    }
  },
  (app) => {
    const col = app.findCollectionByNameOrId('users')
    const field = col.fields.getByName('descricao')
    if (field) {
      col.fields.removeByName('descricao')
      app.save(col)
    }
  },
)
